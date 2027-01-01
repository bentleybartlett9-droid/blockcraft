# Cricket in Unity: first step

This is the start of the Unity version. It is **batting practice only**: one bowler's worth of pace balls,
a plain ground, a plain bat. No fielders, runs, crowd, sounds, menus, career or models yet.

The ball and bat physics are the same as the browser game (checked: 600 hits and 60 deliveries gave the same answers).

## Set it up

1. Install Unity Hub, then **Unity 6 (LTS)**. Tick **Android Build Support** (with OpenJDK and SDK/NDK tools).
2. New project: **3D (Built-In Render Pipeline)**.
3. Copy the `Assets/Scripts` folder from here into the project's `Assets` folder.
4. Window > Package Manager: install **OpenXR Plugin** and **XR Plugin Management**.
5. Edit > Project Settings > XR Plug-in Management: on the **Android** tab tick **OpenXR**.
   Then under OpenXR add the **Oculus Touch Controller Profile** and tick **Meta Quest Support**.
6. File > Build Profiles: switch to **Android**.
7. In a new scene, make an empty object and add the **CricketNets** script to it.
8. Plug the Quest in (developer mode on) and press **Build And Run**.

Pull the right trigger to bowl. If the bat sits at a funny angle, change **Grip Angle** on the CricketNets object.

## Next pieces, in order

1. Check the bat feel on the headset and fix the grip angle.
2. Sounds and the bat models.
3. Runs, getting out and the scoreboard.
4. Fielders and bowlers.
5. Grounds and crowd.
6. Menus and career.
