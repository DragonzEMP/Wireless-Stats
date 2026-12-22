#pragma once

#include <string>
#include "devices.h"

std::string SnapshotToJson(const DevicePollSnapshot& snapshot, const char* source, int pollIntervalSeconds);
std::string DemoSnapshotJson(int pollIntervalSeconds);
