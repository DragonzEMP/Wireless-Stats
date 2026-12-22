// Runs every driver in order. Vendor drivers go first and claim the devices they
// handle; the generic fallbacks then only look at what is left. This is the same
// claim order as Original/Wireless-Device-Battery-Monitor-main/src/devices.cpp.
#include "devices.h"

#include <algorithm>
#include <set>

#include "drivers/drivers.h"
#include "hid.h"

namespace {

const std::set<std::wstring>& EmptySeenBefore() {
    static const std::set<std::wstring> empty;
    return empty;
}

}  // namespace

DevicePollSnapshot PollDevicesSnapshot() {
    DevicePollSnapshot snapshot;
    PollContext ctx;
    ctx.seenBefore = &EmptySeenBefore();
    auto inventory = EnumHidInventory();
    ctx.colls = std::move(inventory.colls);
    snapshot.presentTransports = std::move(inventory.presentTransports);
    snapshot.inventoryComplete = inventory.complete;

    PollSinowealthReceiver(ctx);
    PollGlorious(ctx);
    PollGloriousModelI2(ctx);
    PollAula(ctx);
    PollAulaMouse(ctx);
    PollAulaHeadset(ctx);
    PollEweadn(ctx);
    PollDareu(ctx);
    PollPiao(ctx);
    PollZenith(ctx);
    PollDarmoshark(ctx);
    PollDarmosharkNrf(ctx);
    PollWaizowlOgm(ctx);
    PollAtkSerial(ctx);
    PollAtkMercury(ctx);
    PollAtkKeyboard(ctx);
    PollRedragonEvision(ctx);
    PollPulsar(ctx);
    PollAtkBitmouse(ctx);
    PollChimera(ctx);
    PollHub5565Headsets(ctx);
    PollHecateG5mPro(ctx);
    PollKysona(ctx);
    PollKeychron(ctx);
    PollIChipKeyboard(ctx);
    PollCherry(ctx);
    PollNuphy(ctx);
    PollWobkey(ctx);
    PollNuphyHalo96(ctx);
    PollCrociris(ctx);
    PollXiberia(ctx);
    PollArbiter(ctx);
    PollLamzu(ctx);
    PollEndgame(ctx);
    PollEndgameWe(ctx);
    PollVaxee(ctx);
    PollWlmouse(ctx);
    PollFinalmouse(ctx);
    PollScyrox(ctx);
    PollPwnage(ctx);
    PollNinjutso(ctx);
    PollSprime(ctx);
    PollRawm(ctx);
    PollBloody(ctx);
    PollAkko(ctx);
    PollAkkoKeyboard(ctx);
    PollRongyuan(ctx);
    PollVgnTurbo(ctx);
    PollVgnClient(ctx);
    PollAulaF99Max(ctx);
    PollSonix(ctx);
    PollSonixFefc(ctx);
    PollAjazzAj200p(ctx);
    PollHecateG5(ctx);
    PollFnatic(ctx);
    PollEweadnX23(ctx);
    PollViaDongle(ctx);
    PollSemico(ctx);
    PollAjazzAk992(ctx);
    PollSonyInzone(ctx);
    PollPlayStationLink(ctx);
    PollFractal(ctx);
    PollJabra(ctx);
    PollJbl(ctx);
    PollIkf(ctx);
    PollRog(ctx);
    PollZowie(ctx);
    PollRoyalKludge(ctx);
    PollMchose(ctx);
    PollMchoseA5(ctx);
    PollRapoo(ctx);
    PollAreson(ctx);
    PollMchoseG3(ctx);
    PollMsi(ctx);
    PollMachenike(ctx);
    PollNiceboy(ctx);
    PollMchoseModern(ctx);
    PollXiaomi(ctx);
    PollMchoseHeadset(ctx);
    PollMchoseV9Pro(ctx);
    PollMchoseV9Turbo(ctx);
    PollVgn(ctx);
    PollMchoseKeyboard(ctx);
    PollMiscMice(ctx);
    PollFantech(ctx);
    PollRaigor(ctx);
    PollDexp(ctx);
    PollGamebooster(ctx);
    PollSolakaka(ctx);
    PollRazerHeadsets(ctx);
    PollRazerKrakenV3Pro(ctx);
    PollBarracudaPro(ctx);
    PollHyperX(ctx);
    PollLogitechG435(ctx);
    PollLogitechG435Acb(ctx);
    PollGraphite(ctx);
    PollLogitechG435Jieli(ctx);
    PollLogitechG735(ctx);
    PollLogitechCenturion(ctx);
    PollLogitechG321(ctx);
    PollAstro(ctx);
    PollLogitech(ctx);
    PollRazer(ctx);
    PollSteelSeriesElite(ctx);
    PollSteelSeriesOmni(ctx);
    PollSteelSeries(ctx);
    PollAudeze(ctx);
    PollEndorfy(ctx);
    PollTurtleBeach(ctx);
    PollRoccat(ctx);
    PollAkg(ctx);
    PollNzxt(ctx);
    PollPlantronics(ctx);
    PollScuf(ctx);
    PollCorsair(ctx);
    PollCoolerMaster(ctx);
    PollPlayStation(ctx);
    PollSwitchPro(ctx);
    PollSteamController(ctx);
    PollGameSir(ctx);
    PollFlydigi(ctx);
    PollGameSirCyclone(ctx);
    PollGameSirSapjoy(ctx);
    PollGameSirBle(ctx);
    Poll8BitDo(ctx);
    PollBeitong(ctx);
    PollMojhon(ctx);
    PollSonyPulse3d(ctx);
    PollAirPods(ctx);
    PollPhoneLink(ctx);
    PollGalaxyBuds(ctx);
    PollNothingEar(ctx);
    PollSonyHeadphones(ctx);
    PollMotoBuds(ctx);
    PollMarshall(ctx);
    PollSoundcore(ctx);
    PollMoondrop(ctx);
    PollDarkrim(ctx);
    PollAlienware(ctx);
    PollMaono(ctx);
    PollPressPlayIcarus(ctx);
    PollMl903Nearlink(ctx);
    PollKnownReceivers(ctx);
    PollHidBatteryClass(ctx);
    PollHeadsetControl(ctx);
    PollJblSpeaker(ctx);
    PollBluetooth(ctx);
    PollGenericHid(ctx);
    PollAutoDetect(ctx);
    PollArmorX(ctx);
    PollXInput(ctx);
    PollUnsupported(ctx);
    TagBluetoothControllers(ctx);

    snapshot.transportOutcomes = std::move(ctx.transportOutcomes);
    snapshot.slotOutcomes = std::move(ctx.slotOutcomes);
    snapshot.devices = DedupeByKey(std::move(ctx.out));
    return snapshot;
}

std::vector<DeviceStatus> PollAllDevices() {
    return PollDevicesSnapshot().devices;
}

std::wstring DumpHidCollections() {
    std::wstring out = L"VID:PID    IF  UsagePg:Usage  In  Out Feat  Product\n";
    for (const auto& c : EnumHid()) {
        wchar_t line[160];
        swprintf(line, 160, L"%04X:%04X  %2d  %04X:%04X    %3u %3u %3u   ", c.vid, c.pid, c.iface, c.page(),
                 c.usage(), c.inLen(), c.outLen(), c.featLen());
        out += line + HidProduct(c) + L"\n";
    }
    out += DumpXentaFrames();
    out += DumpAstroFrames();
    out += DumpAirPodsStatus();
    return out;
}

void ShutdownDevices() {
    ShutdownAirPods();
}
