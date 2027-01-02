# Shed Cricket in Unity

**In it:** batting against six bowler styles, fielders, keeper, runs, sixes and fours, bowled, caught, hit wicket,
no LBWs, four grounds (pictures exported from the browser game), 41 bats, five difficulties, left or right hand,
real hit sounds, crowd, buzz on contact, a menu and a scoreboard.

Also in: commentary, a live big screen, bowling yourself (left stick aims, A swaps pace and spin,
hold the trigger, swing and let go), catching, Test matches and a short career.

**Not in it yet:** moving crowd and live screens, commentary, the full career (a short one is in),
online, the silly bats, and the other sports.

**Tested:** ball, bat and fielding give the same answers as the browser game. **Nothing has been run in Unity yet.**

**Also in now:** all 17 bowling styles; Hartley V2 on fire and Bentley's 2nd Gen giant mode after three sixes;
Rico, Rover and Gloria at Orroroo; Louis after three boundaries in a row; bag time at 200; a **Show off** menu for them.
Their running motion is recorded from the browser game. Fielders, keeper and bowler are the browser game's models too, with their run, catch, cheer and bowling actions. Bag time is the kit bag version: Tarrant has lost his cricket bag.

## Set it up

1. Install Unity Hub, then **Unity 6 (LTS)**. Tick **Android Build Support** (with OpenJDK and SDK/NDK tools).
2. New project: **3D (Built-In Render Pipeline)**.
3. Copy everything inside this `Assets` folder into the project's `Assets` folder.
4. Window > Package Manager > Unity Registry: install **OpenXR Plugin** (it brings XR Plug-in Management).
5. Edit > Project Settings > XR Plug-in Management, **Android** tab: tick **OpenXR**.
   Under OpenXR add the **Oculus Touch Controller Profile** and tick **Meta Quest Support**.
6. Top menu: **Shed > Set up the game**.
7. File > Build Profiles: choose **Android**, **Switch Platform**.
8. Plug the Quest in (developer mode on) and press **Build And Run**.

It installs next to your current app, not over it.

## Controls

- Menu: right stick up/down picks a row, left/right changes it, trigger starts.
- Trigger: next ball. Left stick: move where you stand. B (or Y): back to the menu.

The bat sits in your hand the same way as in the browser game. To tip it, change **Bat Lean** on the **Cricket** object.
