#include "i18n.h"

const wchar_t* T(const wchar_t* en) { return en ? en : L""; }

std::wstring T(const std::wstring& en) { return en; }

std::wstring TF(const wchar_t* en, std::initializer_list<std::pair<const wchar_t*, std::wstring>> args) {
    std::wstring out = en ? en : L"";
    for (const auto& arg : args) {
        std::wstring token = std::wstring(L"{") + arg.first + L"}";
        size_t at = 0;
        while ((at = out.find(token, at)) != std::wstring::npos) {
            out.replace(at, token.size(), arg.second);
            at += arg.second.size();
        }
    }
    return out;
}
