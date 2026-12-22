use tauri::image::Image;

const SIZE: u32 = 32;

const DIGITS: [[u8; 7]; 10] = [
    [0b01110, 0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b01110],
    [0b00100, 0b01100, 0b00100, 0b00100, 0b00100, 0b00100, 0b01110],
    [0b01110, 0b10001, 0b00001, 0b00010, 0b00100, 0b01000, 0b11111],
    [0b11110, 0b00001, 0b00001, 0b01110, 0b00001, 0b00001, 0b11110],
    [0b00010, 0b00110, 0b01010, 0b10010, 0b11111, 0b00010, 0b00010],
    [0b11111, 0b10000, 0b11110, 0b00001, 0b00001, 0b10001, 0b01110],
    [0b01110, 0b10000, 0b10000, 0b11110, 0b10001, 0b10001, 0b01110],
    [0b11111, 0b00001, 0b00010, 0b00100, 0b01000, 0b01000, 0b01000],
    [0b01110, 0b10001, 0b10001, 0b01110, 0b10001, 0b10001, 0b01110],
    [0b01110, 0b10001, 0b10001, 0b01111, 0b00001, 0b00001, 0b01110],
];

pub fn render_percent_icon(percent: i32, low: bool, charging: bool) -> Image<'static> {
    let mut rgba = vec![0u8; (SIZE * SIZE * 4) as usize];
    let bg = if charging {
        [14, 42, 58, 255]
    } else if low {
        [58, 18, 24, 255]
    } else {
        [16, 20, 28, 255]
    };
    let fg = if charging {
        [125, 211, 252, 255]
    } else if low {
        [251, 113, 133, 255]
    } else {
        [244, 244, 245, 255]
    };

    for y in 0..SIZE {
        for x in 0..SIZE {
            let dx = x as i32 - 15;
            let dy = y as i32 - 15;
            if dx * dx + dy * dy <= 15 * 15 {
                put(&mut rgba, x, y, bg);
            }
        }
    }

    let label = if percent < 0 {
        "--".to_string()
    } else {
        percent.clamp(0, 100).to_string()
    };
    let scale = if label.len() >= 3 { 2 } else { 3 };
    let glyph_w = 5 * scale;
    let gap = scale;
    let total_w = label.len() as i32 * glyph_w + (label.len() as i32 - 1) * gap;
    let mut x = ((SIZE as i32 - total_w) / 2).max(1);
    let y = ((SIZE as i32 - 7 * scale) / 2).max(1);
    for ch in label.chars() {
        if let Some(digit) = ch.to_digit(10) {
            draw_digit(&mut rgba, x, y, scale, DIGITS[digit as usize], fg);
        } else {
            draw_dash(&mut rgba, x, y + 3 * scale, glyph_w, scale, fg);
        }
        x += glyph_w + gap;
    }

    Image::new_owned(rgba, SIZE, SIZE)
}

fn draw_digit(rgba: &mut [u8], x: i32, y: i32, scale: i32, rows: [u8; 7], color: [u8; 4]) {
    for (row, bits) in rows.iter().enumerate() {
        for col in 0..5 {
            if bits & (1 << (4 - col)) != 0 {
                fill_rect(rgba, x + col * scale, y + row as i32 * scale, scale, scale, color);
            }
        }
    }
}

fn draw_dash(rgba: &mut [u8], x: i32, y: i32, w: i32, h: i32, color: [u8; 4]) {
    fill_rect(rgba, x, y, w, h.max(2), color);
}

fn fill_rect(rgba: &mut [u8], x: i32, y: i32, w: i32, h: i32, color: [u8; 4]) {
    for yy in y..y + h {
        for xx in x..x + w {
            if xx >= 0 && yy >= 0 && xx < SIZE as i32 && yy < SIZE as i32 {
                put(rgba, xx as u32, yy as u32, color);
            }
        }
    }
}

fn put(rgba: &mut [u8], x: u32, y: u32, color: [u8; 4]) {
    let i = ((y * SIZE + x) * 4) as usize;
    rgba[i..i + 4].copy_from_slice(&color);
}
