// The game: a menu, then you bat. Put this on an empty object (Shed > Set up the game does it for you).
//
// Menus: point with your bat hand and pull the trigger.
// Batting: trigger for the next ball, left stick to move where you stand, B to pause.
using System.Collections.Generic;
using Shed;
using UnityEngine;
using UnityEngine.XR;

public class CricketGame : MonoBehaviour
{
    [Tooltip("Degrees to tip the bat forward or back in your hand. The browser game's Bat lean.")] public float batLean = 0;

    // The same grip as the browser game: blade along the way the controller's front points (45 degrees below its handle),
    // face to the bowler when you stand side-on. This is the browser's sum, flipped over for Unity's axes.
    static readonly Quaternion GRIP = Quaternion.Euler(45, 0, 0) * Quaternion.Euler(-90, 0, 0) * Quaternion.Euler(0, 90, 0);
    Vector3 steadyP, rawP; Quaternion steadyQ, rawQ; bool steadied;

    // Takes out the small shakes when the bat is still, and gets out of the way as soon as it moves.
    void Steady(ref Vector3 p, ref Quaternion q, float dt)
    {
        if (!steadied) { steadyP = p; steadyQ = q; steadied = true; }
        else if (dt > 0)
        {
            float moving = Vector3.Distance(p, rawP) / dt, turning = Quaternion.Angle(q, rawQ) * Mathf.Deg2Rad / dt;
            steadyP = Vector3.Lerp(steadyP, p, 1 - Mathf.Exp(-2 * Mathf.PI * (7 + moving * 45) * dt));
            steadyQ = Quaternion.Slerp(steadyQ, q, 1 - Mathf.Exp(-2 * Mathf.PI * (7 + turning * 14) * dt));
        }
        rawP = p; rawQ = q; p = steadyP; q = steadyQ;
    }

    static readonly string[] GROUNDS = { "village", "orroroo", "mcg", "colossus" }, GROUND_NAMES = { "Village green", "Orroroo", "The big stadium", "Colossus" };
    static readonly string[] LEVEL_IDS = { "rookie", "club", "pro", "legend", "insane" };

    enum State { Menu, Ready, RunUp, Bowled, Hit }
    State state = State.Menu;

    Transform rig, head, bat, ball, gateModel, pointer;
    TextMesh board;
    Menus menu;
    GameObject surround, groundMesh;
    AudioSource oneShot, crowd;
    Dictionary<string, List<AudioClip>> sounds;
    readonly System.Random rng = new System.Random();

    string[] batIds; Art.BatFile batFile; BatKind kind = new BatKind();
    int groundAt, levelAt, batAt, leftHand, pickStyle;
    bool chaseFirst, triggerWas, backWas;

    Match match; Mode mode; int style; Shed.Ball delivery; FlightPath path; Plan plan; double clock, pathTime; float runUp;
    double gateAngle, gateWidth; const double GATE_R = 18;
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
        board.characterSize = 0.05f; board.fontSize = 90; board.transform.position = new Vector3(4, 3f, 14); board.anchor = TextAnchor.MiddleCenter; board.alignment = TextAlignment.Center;

        sounds = Art.Sounds();
        oneShot = gameObject.AddComponent<AudioSource>();
        crowd = gameObject.AddComponent<AudioSource>(); crowd.clip = Resources.Load<AudioClip>("audio/crowd"); crowd.loop = true; crowd.volume = 0.25f; crowd.Play();

        gateModel = new GameObject("Gate").transform;
        Art.Shape(PrimitiveType.Cube, new Vector3(-4.5f, 2.5f, 0), new Vector3(0.18f, 5, 0.18f), Color.yellow, gateModel);
        Art.Shape(PrimitiveType.Cube, new Vector3(4.5f, 2.5f, 0), new Vector3(0.18f, 5, 0.18f), Color.yellow, gateModel);
        Art.Shape(PrimitiveType.Cube, new Vector3(0, 5, 0), new Vector3(9.18f, 0.18f, 0.18f), Color.yellow, gateModel);
        gateModel.gameObject.SetActive(false);
        pointer = Art.Shape(PrimitiveType.Cube, Vector3.zero, new Vector3(0.004f, 0.004f, 2), Color.white);
        menu = new Menus(new Vector3(-0.42f, 1.45f, 3.3f));

        groundAt = PlayerPrefs.GetInt("ground"); levelAt = PlayerPrefs.GetInt("level"); leftHand = PlayerPrefs.GetInt("hand");
        batAt = Mathf.Clamp(PlayerPrefs.GetInt("bat"), 0, batIds.Length - 1); LoadBat();
        LoadGround(); SetField(false); Home();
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

    // ---------- menus ----------
    void Open() { state = State.Menu; menu.Clear(); gateModel.gameObject.SetActive(false); ball.position = new Vector3(0, -5, 0); }

    void Save()
    {
        PlayerPrefs.SetInt("ground", groundAt); PlayerPrefs.SetInt("level", levelAt); PlayerPrefs.SetInt("bat", batAt); PlayerPrefs.SetInt("hand", leftHand);
        PlayerPrefs.Save();
    }

    void Home()
    {
        Open(); match = null; board.text = "";
        menu.Title("SHED CRICKET");
        menu.Button(0, "Matches", () => List("Matches")); menu.Button(1, "Challenges", () => List("Challenges"));
        menu.Button(2, "Practice", () => List("Practice")); menu.Button(3, "Play with friends", () => List("Friends"));
        menu.Button(4, "Settings", Settings);
    }

    void List(string group)
    {
        Open(); menu.Title(group);
        var modes = new List<Mode>();
        foreach (var m in Mode.ALL) if (m.group == group) modes.Add(m);
        bool two = modes.Count > 5;
        int half = (modes.Count + 1) / 2;
        for (int i = 0; i < modes.Count; i++)
        {
            var m = modes[i];
            menu.Button(two ? i % half : i, m.name, () => Setup(m), two ? (i < half ? -1 : 1) : 0);
        }
        menu.Button(two ? half : modes.Count, "Back", Home);
    }

    void Setup(Mode m)
    {
        Open(); mode = m; menu.Title(m.name); menu.Note(m.blurb);
        int line = 0;
        menu.Button(line++, "Ground: " + GROUND_NAMES[groundAt], () => { groundAt = (groundAt + 1) % GROUNDS.Length; LoadGround(); Setup(m); });
        menu.Button(line++, "Difficulty: " + LEVEL_IDS[levelAt], () => { levelAt = (levelAt + 1) % LEVEL_IDS.Length; Setup(m); });
        menu.Button(line++, "Bat: " + batFile.name, () => Bats(m));
        if (m.versus) menu.Button(line++, chaseFirst ? "You chase" : "You bat first", () => { chaseFirst = !chaseFirst; Setup(m); });
        if (m.pick) menu.Button(line++, "Bowler: " + Bowlers.STYLES[pickStyle].name, () => { pickStyle = (pickStyle + 1) % Bowlers.STYLES.Length; Setup(m); });
        menu.Button(line++, "PLAY", () => Begin(1));
        menu.Button(line, "Back", () => List(m.group));
    }

    void Bats(Mode m)
    {
        Open(); menu.Title("Bats"); menu.Note((batAt + 1) + " of " + batIds.Length + ": " + batFile.name);
        menu.Button(0, "Next bat", () => { batAt = (batAt + 1) % batIds.Length; LoadBat(); Bats(m); });
        menu.Button(1, "Last bat", () => { batAt = (batAt + batIds.Length - 1) % batIds.Length; LoadBat(); Bats(m); });
        menu.Button(2, "Done", () => { Save(); if (m == null) Settings(); else Setup(m); });
        bat.gameObject.SetActive(true);
    }

    void Settings()
    {
        Open(); menu.Title("Settings");
        menu.Button(0, "Bat hand: " + (leftHand == 1 ? "left" : "right"), () => { leftHand = 1 - leftHand; Save(); Settings(); });
        menu.Button(1, "Bat: " + batFile.name, () => Bats(null));
        menu.Button(2, "Crowd noise: " + (crowd.volume > 0 ? "on" : "off"), () => { crowd.volume = crowd.volume > 0 ? 0 : 0.25f; Settings(); });
        menu.Button(3, "Reset where I stand", () => rig.position = new Vector3(-0.42f, 0, 1.05f));
        menu.Button(4, "Back", Home);
    }

    void Pause()
    {
        
        Open(); menu.Title("Paused");
        menu.Button(0, "Keep playing", () => { menu.Clear(); state = State.Ready; if (mode.gates) gateModel.gameObject.SetActive(true); Score(""); });
        menu.Button(1, "Start again", () => Begin(match.cupRound));
        menu.Button(2, "Finish now", () => { match.Finish(); Result(); });
        menu.Button(3, "Main menu", Home);
    }

    void Result()
    {
        Open();
        var c = match.Card;
        menu.Title(match.result.Split('\n')[0]);
        string best = "";
        if (mode.players == 1)
        {
            string key = "best-" + mode.id + "-" + LEVEL_IDS[levelAt];
            if (c.runs > PlayerPrefs.GetInt(key)) { PlayerPrefs.SetInt(key, c.runs); PlayerPrefs.Save(); best = "\nNew best!"; }
            menu.Note(c.runs + "/" + c.wickets + " from " + c.balls + " balls   best " + PlayerPrefs.GetInt(key) + best);
        }
        else menu.Note(match.result.Substring(match.result.IndexOf('\n') + 1));
        int line = 0;
        if (mode.id == "cup" && match.won && match.cupRound < 3) { int next = match.cupRound + 1; menu.Button(line++, next == 3 ? "Play the final" : "Play the semi final", () => Begin(next)); }
        else menu.Button(line++, "Play again", () => Begin(1));
        menu.Button(line, "Main menu", Home);
        if (mode.id == "cup" && match.won && match.cupRound == 3) menu.Note("You won the World Cup!");
    }

    // ---------- playing ----------
    void Begin(int cupRound)
    {
        Save(); menu.Clear();
        match = new Match(mode, LEVEL_IDS[levelAt], chaseFirst && mode.versus, rng, cupRound);
        NewBowler(); if (mode.gates) NewGate();
        state = State.Ready;
        Score("Pull the trigger when ready");
    }

    void NewBowler()
    {
        style = mode.style >= 0 ? mode.style : mode.pick ? pickStyle : rng.Next(Bowlers.STYLES.Length);
        SetField(Bowlers.STYLES[style].spin);
    }

    void NewGate()
    {
        gateAngle = (rng.NextDouble() * 170 - 85) * System.Math.PI / 180;
        gateWidth = System.Math.Max(0.42, 0.8 - 0.07 * match.gateHits);
        gateModel.gameObject.SetActive(true);
        gateModel.position = ToUnity(new V3(System.Math.Sin(gateAngle) * GATE_R, 0, -System.Math.Cos(gateAngle) * GATE_R));
        gateModel.rotation = Quaternion.LookRotation(new Vector3(gateModel.position.x, 0, gateModel.position.z));
        gateModel.localScale = new Vector3((float)gateWidth, 1, 1);
    }

    // The step along the ball's path where it goes through the gate, or 0.
    int ThroughGate()
    {
        double c = System.Math.Cos(gateAngle), s = System.Math.Sin(gateAngle);
        for (int i = 1; i < path.pts.Count; i++)
        {
            V3 a = path.pts[i - 1], b = path.pts[i];
            if (a.x * s - a.z * c - GATE_R < 0 && b.x * s - b.z * c - GATE_R >= 0)
                return System.Math.Abs(b.x * c + b.z * s) < 4.5 * gateWidth && b.y < 5 ? i : 0;
        }
        return 0;
    }

    void Score(string line)
    {
        var c = match.Card;
        string top = c.runs + "/" + c.wickets + "   " + c.Overs + (c.maxBalls < 100000 ? " of " + (c.maxBalls / 6) + "." + (c.maxBalls % 6) : "") + " overs";
        if (mode.players > 1) top = "Player " + (match.player + 1) + ":  " + top;
        if (match.target > 0) top += "\nNeed " + System.Math.Max(0, match.target - c.runs) + " from " + (c.maxBalls - c.balls);
        if (mode.round) top += "\n" + match.lit.Count + " of 8 parts";
        if (mode.gates) top += "\nThrough the gate: " + match.gateHits;
        board.text = top + "\nBatter " + c.batterRuns + " (" + c.batterBalls + ")   4s " + c.fours + "   6s " + c.sixes + "\nBowling: " + Bowlers.STYLES[style].name + "\n" + line;
    }

    void StartBall()
    {
        for (int i = 0; i < men.Length; i++) Stand(i, homes[i]);
        runUp = 0; state = State.RunUp; ball.position = new Vector3(0, -5, 0); Score("");
    }

    void Release()
    {
        var d = Bowlers.Choose(style, Shed.Physics.LEVELS[LEVEL_IDS[levelAt]], rng);
        int faced = match.Card.balls;
        if (mode.id == "express") d.speed *= 1.45 + faced * 0.02;
        if (mode.id == "spinweb") { d.turn *= 2.4; d.speed *= 1.14; }
        if (mode.id == "rearguard") d.speed *= 1.06 + faced * 0.003;
        if (mode.id == "survival") d.speed *= 1.04 + System.Math.Min(0.55, faced * 0.012);
        var from = new V3(0.7, 2.15, -18.9);
        delivery = new Shed.Ball(from, Shed.Physics.SolveDelivery(from, d), d);
        ball.position = ToUnity(from); ball.GetComponent<TrailRenderer>().Clear();
        clock = 0; state = State.Bowled;
    }

    void Finish(int runs, bool isOut, string words, double metres = 0, int part = -1)
    {
        int who = match.player;
        bool overEnd = match.Ball(runs, isOut, metres, part);
        if (match.done) { Result(); return; }
        state = State.Ready;
        if (overEnd || who != match.player) NewBowler();
        if (mode.gates) NewGate();
        Score(words + (who != match.player ? "\nPlayer " + (match.player + 1) + ", your turn" : overEnd ? "\nNew over" : ""));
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
        var held = rig.rotation * rot;
        var batAt = world;
        Steady(ref batAt, ref held, Mathf.Min(Time.deltaTime, 0.05f));
        var turned = held * GRIP * Quaternion.Euler(-batLean, 0, 0);
        bat.SetPositionAndRotation(batAt, turned);
        InputDevices.GetDeviceAtXRNode(XRNode.LeftHand).TryGetFeatureValue(CommonUsages.primary2DAxis, out var move);

        float dt = Mathf.Min(Time.deltaTime, 0.05f);
        V3 h = ToGame(batAt); Q4 q = ToGame(turned);

        pointer.gameObject.SetActive(state == State.Menu);
        bat.gameObject.SetActive(state != State.Menu || menu.title == "Bats");
        if (state == State.Menu)
        {
            var aim = rig.rotation * rot * Vector3.forward;
            pointer.SetPositionAndRotation(world + aim, rig.rotation * rot);
            menu.Point(world, aim, pressed);
        }
        else
        {
            if (move.magnitude > 0.3f)
            {
                var p = rig.position + new Vector3(move.x, 0, move.y) * (dt * 0.8f);
                rig.position = new Vector3(Mathf.Clamp(p.x, -1.5f, 1), 0, Mathf.Clamp(p.z, -0.3f, 2.2f));
            }
            if (backPressed && state == State.Ready) Pause();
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
        // Some challenges make you middle it.
        var held = !mode.hard ? kind : new BatKind { w = kind.w, len = kind.len, power = kind.power * 0.9, sweet = kind.sweet * 0.7, weight = kind.weight, boost = kind.boost, spot = kind.spot };
        var hit = Shed.Physics.BatContact(p0, delivery.p, delivery.v, lastHand, lastQ, h, q, batV, batW, dt, level, held);
        if (hit != null)
        {
            path = Shed.Physics.SimulatePath(hit.p, hit.v, false, hit.spin);
            plan = Fielding.PlanIt(path, fielders, LEVEL_IDS[levelAt], rng.NextDouble);
            if (mode.gates)
            {
                int through = ThroughGate(), i = through > 0 ? through : Mathf.Min(path.pts.Count - 1, 300);
                plan = new Plan { type = "gate", runs = through > 0 ? 10 : 0, i = i, t = i * Shed.Physics.PATH_DT };
            }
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
        int part = (int)((System.Math.Atan2(plan.fielder >= 0 ? plan.p.x : path.pts[plan.i].x, -(plan.fielder >= 0 ? plan.p.z : path.pts[plan.i].z)) + System.Math.PI) / (System.Math.PI / 4)) % 8;
        if (plan.type == "gate") Finish(plan.runs, false, plan.runs > 0 ? "Through the gate!" : "Missed the gate");
        else if (plan.type == "six") { oneShot.PlayOneShot(Resources.Load<AudioClip>("audio/cheer")); Finish(6, false, "SIX!  " + Mathf.RoundToInt((float)path.carry) + " m", path.carry, part); }
        else if (plan.type == "four") { oneShot.PlayOneShot(Resources.Load<AudioClip>("audio/cheer"), 0.7f); Finish(4, false, "FOUR!", 0, part); }
        else if (plan.type == "caught") Finish(0, true, "OUT! Caught");
        else if (plan.type == "stumps") { Play("stumps"); Finish(0, true, "OUT! Played on"); }
        else Finish(plan.runs, false, plan.runs == 0 ? "No run" : plan.runs == 1 ? "1 run" : plan.runs + " runs", 0, part);
    }
}
