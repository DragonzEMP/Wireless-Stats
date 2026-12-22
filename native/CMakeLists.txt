cmake_minimum_required(VERSION 3.16)
project(battery-poller LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

file(GLOB BATTERY_DRIVER_SOURCES CONFIGURE_DEPENDS
    "${CMAKE_CURRENT_SOURCE_DIR}/drivers/*.cpp")

add_executable(battery-poller
    poller_main.cpp
    json_out.cpp
    devices.cpp
    hid.cpp
    device_prefs.cpp
    ${BATTERY_DRIVER_SOURCES}
)

target_include_directories(battery-poller PRIVATE
    "${CMAKE_CURRENT_SOURCE_DIR}"
    "${CMAKE_CURRENT_SOURCE_DIR}/drivers"
)

target_compile_definitions(battery-poller PRIVATE
    UNICODE
    _UNICODE
    _WIN32_WINNT=0x0A00
    WINVER=0x0A00
    NOMINMAX
)

if(MSVC)
    target_compile_options(battery-poller PRIVATE /W3 /utf-8 /EHsc)
    # Release: favor size, whole-program optimization, no debug symbols.
    target_compile_options(battery-poller PRIVATE
        $<$<CONFIG:Release>:/O1>
        $<$<CONFIG:Release>:/Os>
        $<$<CONFIG:Release>:/GL>
        $<$<CONFIG:Release>:/Gy>
        $<$<CONFIG:Release>:/Gw>
        $<$<CONFIG:Release>:/GF>
    )
    target_link_options(battery-poller PRIVATE
        $<$<CONFIG:Release>:/LTCG>
        $<$<CONFIG:Release>:/OPT:REF>
        $<$<CONFIG:Release>:/OPT:ICF>
        $<$<CONFIG:Release>:/INCREMENTAL:NO>
        $<$<CONFIG:Release>:/DEBUG:NONE>
    )
    set_property(TARGET battery-poller PROPERTY
        INTERPROCEDURAL_OPTIMIZATION_RELEASE TRUE)
    set_property(TARGET battery-poller PROPERTY
        MSVC_DEBUG_INFORMATION_FORMAT "$<$<CONFIG:Debug>:ProgramDatabase>")
else()
    target_compile_options(battery-poller PRIVATE -Wall -Wno-missing-field-initializers)
    target_compile_options(battery-poller PRIVATE -municode)
    target_compile_options(battery-poller PRIVATE
        $<$<CONFIG:Release>:-Os>
        $<$<CONFIG:Release>:-ffunction-sections>
        $<$<CONFIG:Release>:-fdata-sections>
    )
    target_link_options(battery-poller PRIVATE -municode -static)
    target_link_options(battery-poller PRIVATE
        $<$<CONFIG:Release>:-Wl,--gc-sections>
        $<$<CONFIG:Release>:-s>
    )
endif()

target_link_libraries(battery-poller PRIVATE
    hid
    setupapi
    cfgmgr32
    ole32
    oleaut32
    runtimeobject
    ws2_32
    bluetoothapis
)

set_target_properties(battery-poller PROPERTIES
    OUTPUT_NAME "battery-poller"
    RUNTIME_OUTPUT_DIRECTORY "${CMAKE_BINARY_DIR}/bin"
    RUNTIME_OUTPUT_DIRECTORY_RELEASE "${CMAKE_BINARY_DIR}/bin"
    RUNTIME_OUTPUT_DIRECTORY_DEBUG "${CMAKE_BINARY_DIR}/bin"
)
