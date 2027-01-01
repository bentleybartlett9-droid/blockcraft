// The game: a menu, then you bat. Put this on an empty object (Shed > Set up the game does it for you).
//
// Menu: right stick up/down picks a row, left/right changes it, trigger starts.
// Batting: trigger for the next ball, left stick to move where you stand, B to go back to the menu.
using System.Collections.Generic;
using Shed;
using UnityEngine;
using UnityEngine.XR;

public class CricketGame : MonoBehaviour
{
    [Tooltip("How the bat sits in your hand. Change until it feels like the browser game.")] public Vector3 gripAngle = new Vector3(-45, 0, 0);

    static readonly string[] GROUNDS = { "village", "orroroo", "mcg", "colossus" }, GROUND_NAMES = { "Village green", "Orroroo", "The big stadium", "Colossus" };
    static readonly string[] LEVEL_IDS = { "rookie", "club", "pro", "legend", "insane" };
    static readonly int[] OVERS = { 2, 5, 10, 20 };

    enum State { Menu, Ready, RunUp, Bowled, Hit, Done }
    State state = State.Menu;

    Transform rig, head, bat, ball;
    TextMesh board;
    GameObject surround, groundMesh;
    AudioSource oneShot, crowd;
    Dictionary<string, List<AudioClip>> sounds;
    readonly System.Random rng = new System.Random();

    string[] batIds; Art.BatFile batFile; BatKind kind = new BatKind();
    int row, groundAt, levelAt, batAt, oversAt = 1, leftHand;
    float stickWait; bool triggerWas, backWas;

    Innings innings; int style; Shed.Ball delivery; FlightPath path; Plan plan; double clock, pathTime; float runUp;
    readonly Transform[] men = new Transform[11]; readonly List<Fielder> fielders = new List<Fielder>(); readonly Vector3[] homes = new Vector3[11];
    V3 lastHand; Q4 lastQ; Quaternion lastRot; bool hadLast;

    // The browser game's axes and Unity's differ only in which way z points.
    static Vector3 ToUnity(V3 v) => new Vector3((float)v.x, (float)v.y, (float)-v.z);
    static V3 ToGame(Vector3 v) => new V3(v.x, v.y, -v.z);
    static Q4 ToGame(Quaternion q) => new Q4(-q.x, -q.y, q.z, q.w);
    XRNode Hand => leftHand == 1 ? XRNode.LeftHand : XRNode.RightHand;

    void Start()
    {
        var subsystems = new List<XRInputSubsystem>();
        SubsystemManager.GetSubsystems(subsystems);
        foreach (var s in subsystems) s.TrySetTrackingOriginMode(TrackingOriginModeFlags.Floor);

        rig = new GameObject("Rig").transform; rig.position = new Vector3(-0.42f, 0, 1.05f);
        var cam = Camera.main != null ? Camera.main : new GameObject("Camera").AddComponent<Camera>();
        head = cam.transform; head.SetParent(rig, false); head.localPosition = new Vector3(0, 1.6f, 0);
        cam.nearClipPlane = 0.05f; cam.farClipPlane = 1000;
        if (cam.GetComponent<AudioListener>() == null) cam.gameObject.AddComponent<AudioListener>();
        var sun = new GameObject("Sun").AddComponent<Light>(); sun.type = LightType.Directional; sun.intensity = 1.1f; sun.transform.rotation = Quaternion.Euler(50, -30, 0);
        RenderSettings.ambientMode = UnityEngine.Rendering.AmbientMode.Flat; RenderSettings.ambientLight = new Color(0.55f, 0.55f, 0.55f);

        foreach (float z in new[] { 0f, (float)Shed.Physics.PITCH })
            for (int i = -1; i <= 1; i++)
                Art.Shape(PrimitiveType.Cylinder, new Vector3(i * 0.095f, 0.355f, z), new Vector3(0.038f, 0.355f, 0.038f), new Color(0.93f, 0.85f, 0.6f));
        ball = Art.Shape(PrimitiveType.Sphere, new Vector3(0, -5, 0), Vector3.one * (float)(2 * Shed.Physics.BALL_R), new Color(0.75f, 0.06f, 0.05f));
        var trail = ball.gameObject.AddComponent<TrailRenderer>();
        trail.time = 0.5f; trail.startWidth = 0.05f; trail.endWidth = 0; trail.material = ball.GetComponent<Renderer>().material;

        for (int i = 0; i < men.Length; i++) men[i] = Art.Person(i < 9 ? "Fielder" : i == 9 ? "Keeper" : "Bowler", new Color(0.75f, 0.12f, 0.15f));

        bat = new GameObject("Bat").transform;
        batIds = Art.BatIds(); LoadBat();

        board = new GameObject("Board").AddComponent<TextMesh>();
        board.font = Resources.GetBuiltinResource<Font>("LegacyRuntime.ttf");
        board.GetComponent<MeshRenderer>().sharedMaterial = board.font.material;
        board.characterSize = 0.05f; board.fontSize = 90; board.anchor = TextAnchor.MiddleCenter; board.alignment = TextAlignment.Center;

        sounds = Art.Sounds();
        oneShot = gameObject.AddComponent<AudioSource>();
        crowd = gameObject.AddComponent<AudioSource>(); crowd.clip = Resources.Load<AudioClip>("audio/crowd"); crowd.loop = true; crowd.volume = 0.25f; crowd.Play();

        LoadGround(); SetField(false); Menu();
        Application.onBeforeRender += TrackHead;
    }

    void OnDestroy() => Application.onBeforeRender -= TrackHead;

    void TrackHead()
    {
        var d = InputDevices.GetDeviceAtXRNode(XRNode.CenterEye);
        if (d.TryGetFeatureValue(CommonUsages.centerEyePosition, out var p)) head.localPosition = p;
        if (d.TryGetFeatureValue(CommonUsages.centerEyeRotation, out var q)) head.localRotation = q;
        if (surround != null) surround.transform.position = head.position;
    }

    void Play(string name, float volume = 1)
    {
        if (sounds.TryGetValue(name, out var list) && list.Count > 0) oneShot.PlayOneShot(list[rng.Next(list.Count)], volume);
    }

    void LoadGround()
    {
        if (surround != null) Destroy(surround);
        if (groundMesh != null) Destroy(groundMesh);
        surround = Art.Surround(GROUNDS[groundAt]); groundMesh = Art.Ground(GROUNDS[groundAt]);
        Resources.UnloadUnusedAssets();
    }

    void LoadBat()
    {
        batFile = Art.LoadBat(batIds[batAt].Trim());
        Art.BuildBat(batFile, bat);
        kind = new BatKind { w = batFile.w, len = batFile.len, power = batFile.power, sweet = batFile.sweet, weight = batFile.weight, boost = batFile.boost, spot = batFile.spot };
    }

    void SetField(bool spin)
    {
        var at = spin ? Fielding.SPIN : Fielding.PACE;
        fielders.Clear();
        for (int i = 0; i < 11; i++)
        {
            var f = new Fielder();
            if (i < 9) { double a = at[i][0] * System.Math.PI / 180, r = at[i][1]; f.x = System.Math.Sin(a) * r; f.z = -System.Math.Cos(a) * r; }
            else if (i == 9) { f.role = "keeper"; f.x = 0; f.z = spin ? 1.3 : 9; }
            else { f.role = "bowler"; f.x = 0.7; f.z = -18; }
            fielders.Add(f);
            homes[i] = ToUnity(new V3(f.x, 0, f.z));
            Stand(i, homes[i]);
        }
    }

    void Stand(int i, Vector3 at)
    {
        men[i].position = at;
        men[i].rotation = Quaternion.LookRotation(new Vector3(-at.x, 0, -at.z + 0.01f));
    }

    void Menu()
    {
        state = State.Menu;
        board.transform.position = new Vector3(-0.42f, 1.7f, 4.5f);
        string[] rows =
        {
            "Ground: " + GROUND_NAMES[groundAt], "Difficulty: " + LEVEL_IDS[levelAt], "Bat: " + batFile.name,
            "Overs: " + OVERS[oversAt], "Bat hand: " + (leftHand == 1 ? "left" : "right"), "Start batting"
        };
        for (int i = 0; i < rows.Length; i++) rows[i] = i == row ? "> " + rows[i] + " <" : rows[i];
        board.text = "SHED CRICKET\n\n" + string.Join("\n", rows);
    }

    void MenuInput(Vector2 stick, bool pressed)
    {
        stickWait -= Time.deltaTime;
        if (stick.magnitude < 0.5f) stickWait = 0;
        else if (stickWait <= 0)
        {
            stickWait = 0.3f;
            if (Mathf.Abs(stick.y) > Mathf.Abs(stick.x)) row = (row + (stick.y > 0 ? 5 : 1)) % 6;
            else
            {
                int d = stick.x > 0 ? 1 : -1;
                if (row == 0) { groundAt = (groundAt + d + GROUNDS.Length) % GROUNDS.Length; LoadGround(); }
                if (row == 1) levelAt = (levelAt + d + 5) % 5;
                if (row == 2) { batAt = (batAt + d + batIds.Length) % batIds.Length; LoadBat(); }
                if (row == 3) oversAt = (oversAt + d + OVERS.Length) % OVERS.Length;
                if (row == 4) leftHand = 1 - leftHand;
            }
            Menu();
        }
        if (pressed)
        {
            innings = new Innings { overs = OVERS[oversAt] };
            NewBowler();
            state = State.Ready;
            board.transform.position = new Vector3(4, 2.6f, 14);
            Score("Pull the trigger when ready");
        }
    }

    void NewBowler()
    {
        style = rng.Next(Bowlers.STYLES.Length);
        SetField(Bowlers.STYLES[style].spin);
    }

    void Score(string line)
    {
        board.text = innings.runs + "/" + innings.wickets + "   overs " + innings.Overs + " of " + innings.overs +
            "\nYou " + innings.batterRuns + " (" + innings.batterBalls + ")   4s " + innings.fours + "   6s " + innings.sixes +
            "\nBowling: " + Bowlers.STYLES[style].name + "\n\n" + line;
    }

    void StartBall()
    {
        for (int i = 0; i < men.Length; i++) Stand(i, homes[i]);
        runUp = 0; state = State.RunUp; ball.position = new Vector3(0, -5, 0); Score("");
    }

    void Release()
    {
        var d = Bowlers.Choose(style, Shed.Physics.LEVELS[LEVEL_IDS[levelAt]], rng);
        var from = new V3(0.7, 2.15, -18.9);
        delivery = new Shed.Ball(from, Shed.Physics.SolveDelivery(from, d), d);
        ball.position = ToUnity(from); ball.GetComponent<TrailRenderer>().Clear();
        clock = 0; state = State.Bowled;
    }

    void Finish(int runs, bool isOut, string words)
    {
        innings.Ball(runs, isOut);
        string line = words;
        if (isOut) innings.NextBatter();
        if (innings.Over) { state = State.Done; Score(line + "\n\nInnings over! Trigger for the menu"); return; }
        state = State.Ready;
        bool newOver = innings.balls % 6 == 0;
        if (newOver) NewBowler();
        Score(line + (newOver ? "\nNew over" : ""));
    }

    void Update()
    {
        var hand = InputDevices.GetDeviceAtXRNode(Hand);
        Vector3 pos = new Vector3(0.25f, 0.9f, 0.25f); Quaternion rot = Quaternion.identity; bool trigger = false, back = false;
        if (hand.isValid)
        {
            hand.TryGetFeatureValue(CommonUsages.devicePosition, out pos);
            hand.TryGetFeatureValue(CommonUsages.deviceRotation, out rot);
            hand.TryGetFeatureValue(CommonUsages.triggerButton, out trigger);
            hand.TryGetFeatureValue(CommonUsages.secondaryButton, out back);
        }
        bool pressed = trigger && !triggerWas, backPressed = back && !backWas;
        triggerWas = trigger; backWas = back;

        TrackHead();
        var world = rig.TransformPoint(pos);
        var turned = rig.rotation * rot * Quaternion.Euler(gripAngle);
        bat.SetPositionAndRotation(world, turned);

        InputDevices.GetDeviceAtXRNode(XRNode.RightHand).TryGetFeatureValue(CommonUsages.primary2DAxis, out var stick);
        InputDevices.GetDeviceAtXRNode(XRNode.LeftHand).TryGetFeatureValue(CommonUsages.primary2DAxis, out var move);

        float dt = Mathf.Min(Time.deltaTime, 0.05f);
        V3 h = ToGame(world); Q4 q = ToGame(turned);

        if (state == State.Menu) MenuInput(stick, pressed);
        else
        {
            if (move.magnitude > 0.3f)
            {
                var p = rig.position + new Vector3(move.x, 0, move.y) * (dt * 0.8f);
                rig.position = new Vector3(Mathf.Clamp(p.x, -1.5f, 1), 0, Mathf.Clamp(p.z, -0.3f, 2.2f));
            }
            if (backPressed) Menu();
            else if (state == State.Done) { if (pressed) Menu(); }
            else if (state == State.Ready) { if (pressed) StartBall(); }
            else if (state == State.RunUp) RunUp(dt);
            else if (state == State.Bowled) { if (dt > 0 && hadLast) StepBall(dt, h, q, turned); }
            else if (state == State.Hit) Follow(dt);
        }
        lastHand = h; lastQ = q; lastRot = turned; hadLast = true;
    }

    void RunUp(float dt)
    {
        runUp += dt / 2;
        var at = Vector3.Lerp(new Vector3(0.7f, 0, 28), new Vector3(0.7f, 0, 18.9f), runUp);
        at.y = Mathf.Abs(Mathf.Sin(runUp * 25)) * 0.08f;
        Stand(10, at);
        if (runUp >= 1) Release();
    }

    // The bat knocking the stumps over is out too.
    bool BatInStumps()
    {
        for (float y = (float)Shed.Physics.YBOT; y <= (float)Shed.Physics.YTOP; y += 0.06f)
        {
            var p = bat.TransformPoint(new Vector3(0, y, 0));
            if (Mathf.Abs(p.x) < 0.12f && Mathf.Abs(p.z) < 0.035f && p.y < 0.72f) return true;
        }
        return false;
    }

    void StepBall(float dt, V3 h, Q4 q, Quaternion turned)
    {
        if (BatInStumps()) { Play("stumps"); Finish(0, true, "OUT! Hit your own stumps"); return; }

        // The bat's speed and spin at the hand, from how far it moved since the last frame.
        V3 batV = (h - lastHand) * (1.0 / dt);
        (turned * Quaternion.Inverse(lastRot)).ToAngleAxis(out float angle, out Vector3 axis);
        if (angle > 180) angle -= 360;
        V3 batW = new V3(0, 0, 0);
        if (Mathf.Abs(angle) > 0.001f)
        {
            Vector3 w = axis * (angle * Mathf.Deg2Rad / dt);
            batW = new V3(-w.x, -w.y, w.z); // a spin flips the other way round from a direction
        }

        int steps = Mathf.Max(1, Mathf.CeilToInt(dt * 240)); double step = dt / steps;
        V3 p0 = delivery.p;
        bool bounced = delivery.bounced;
        for (int i = 0; i < steps; i++) Shed.Physics.StepDelivery(delivery, step);
        if (delivery.bounced && !bounced) Play("bounce", 0.6f);
        clock += dt;

        var level = Shed.Physics.LEVELS[LEVEL_IDS[levelAt]];
        var hit = Shed.Physics.BatContact(p0, delivery.p, delivery.v, lastHand, lastQ, h, q, batV, batW, dt, level, kind);
        if (hit != null)
        {
            path = Shed.Physics.SimulatePath(hit.p, hit.v, false, hit.spin);
            plan = Fielding.PlanIt(path, fielders, LEVEL_IDS[levelAt], rng.NextDouble);
            pathTime = 0; state = State.Hit;
            Play(hit.edge || hit.quality < 0.4 ? "tap" : hit.batSpeed > 9 ? "crack" : "bat", Mathf.Clamp01(0.4f + (float)hit.batSpeed / 15));
            var device = InputDevices.GetDeviceAtXRNode(Hand);
            if (device.isValid) device.SendHapticImpulse(0, Mathf.Clamp01(0.4f + 0.6f * (float)hit.quality), 0.08f);
            return;
        }
        ball.position = ToUnity(delivery.p);
        if (Shed.Physics.HitsStumps(p0, delivery.p)) { Play("stumps"); Finish(0, true, "BOWLED!"); }
        else if (delivery.p.z > 2 || clock > 5) Finish(0, false, "Dot ball");
    }

    void Follow(float dt)
    {
        pathTime += dt;
        double stop = plan.i * Shed.Physics.PATH_DT;
        if (pathTime < stop)
        {
            int i = Mathf.Min((int)(pathTime / Shed.Physics.PATH_DT), path.pts.Count - 2);
            ball.position = ToUnity(V3.Lerp(path.pts[i], path.pts[i + 1], pathTime / Shed.Physics.PATH_DT - i));
        }
        else ball.position = ToUnity(path.pts[plan.i]);

        bool fielded = plan.type == "fielded" || plan.type == "caught";
        if (plan.fielder >= 0)
        {
            var spot = ToUnity(new V3(plan.p.x, 0, plan.p.z));
            var start = homes[plan.fielder];
            Stand(plan.fielder, Vector3.Lerp(start, spot, (float)(pathTime / System.Math.Max(0.3, plan.t))));
        }
        // Nothing is shown until it reaches the rope or they get it back.
        double end = fielded ? System.Math.Max(plan.t + 0.8, plan.runs * Fielding.RUN_TIME) : stop + 0.2;
        if (pathTime < end) return;
        if (plan.type == "six") { oneShot.PlayOneShot(Resources.Load<AudioClip>("audio/cheer")); Finish(6, false, "SIX!  " + Mathf.RoundToInt((float)path.carry) + " m"); }
        else if (plan.type == "four") { oneShot.PlayOneShot(Resources.Load<AudioClip>("audio/cheer"), 0.7f); Finish(4, false, "FOUR!"); }
        else if (plan.type == "caught") Finish(0, true, "OUT! Caught");
        else if (plan.type == "stumps") { Play("stumps"); Finish(0, true, "OUT! Played on"); }
        else Finish(plan.runs, false, plan.runs == 0 ? "No run" : plan.runs == 1 ? "1 run" : plan.runs + " runs");
    }
}
