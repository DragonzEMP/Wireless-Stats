fn main() {
    let mut attrs = tauri_build::Attributes::new();
    #[cfg(windows)]
    {
        attrs = attrs.windows_attributes(
            tauri_build::WindowsAttributes::new()
                .app_manifest(include_str!("windows-app.manifest")),
        );
    }
    tauri_build::try_build(attrs).expect("failed to run tauri-build");

    #[cfg(windows)]
    compile_widget();
}

#[cfg(windows)]
fn compile_widget() {
    let src = std::path::PathBuf::from("../native/widget/src");
    let native = std::path::PathBuf::from("../native/widget/native");

    println!("cargo:rerun-if-changed={}", src.display());
    println!("cargo:rerun-if-changed={}", native.display());
    println!("cargo:rerun-if-changed=windows-app.manifest");

    let mut build = cc::Build::new();
    build
        .cpp(true)
        .std("c++17")
        .flag_if_supported("/utf-8")
        .flag_if_supported("/EHsc");
    if std::env::var("PROFILE").as_deref() == Ok("release") {
        build.flag_if_supported("/O1");
        build.flag_if_supported("/Os");
        build.flag_if_supported("/Gy");
    }
    build
        .define("UNICODE", None)
        .define("_UNICODE", None)
        .define("NOMINMAX", None)
        .define("_WIN32_WINNT", "0x0A00")
        .define("WINVER", "0x0A00")
        .include(&src)
        .include(&native)
        .file(src.join("widget.cpp"))
        .file(src.join("brands.cpp"))
        .file(src.join("icon_image.cpp"))
        .file(src.join("i18n.cpp"))
        .file(src.join("widget_host.cpp"))
        .compile("wireless_widget");

    for lib in [
        "user32",
        "gdi32",
        "dwmapi",
        "ole32",
        "oleaut32",
        "uuid",
        "advapi32",
        "windowscodecs",
        "d3d11",
        "dxgi",
        "d2d1",
        "dcomp",
        "msimg32",
    ] {
        println!("cargo:rustc-link-lib={lib}");
    }
}
