#pragma once
#include <initializer_list>
#include <string>
#include <utility>

const wchar_t* T(const wchar_t* en);
std::wstring T(const std::wstring& en);
std::wstring TF(const wchar_t* en, std::initializer_list<std::pair<const wchar_t*, std::wstring>> args);
