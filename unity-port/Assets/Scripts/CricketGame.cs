// The game: a menu, then you bat. Put this on an empty object (Shed > Set up the game does it for you).
//
// Menus: point with your bat hand and pull the trigger.
// Batting: trigger for the next ball, left stick to move where you stand, B to pause.
using System.Collections.Generic;
using Shed;
using UnityEngine;
using UnityEngine.XR;

public partial class CricketGame : MonoBehaviour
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

    static readonly string[] GROUNDS = { "village", "orroroo", "mcg", "colossus", "adelaide" }, GROUND_NAMES = { "Village green", "Orroroo", "The big stadium", "Colossus", "Adelaide Oval" };
    static readonly string[] LEVEL_IDS = { "rookie", "club", "pro", "legend", "insane" };

    enum State { Menu, Ready, RunUp, Bowled, Hit }
    State state = State.Menu;

    Transform rig, head, bat, ball, gateModel, pointer;
    TextMesh board;
    Menus menu; Effects effects; Extras extras; Commentary box; Atmosphere atmosphere;
    int inRow; bool hadLouis;
    GameObject surround, groundMesh;
    AudioSource oneShot, crowd;
    Dictionary<string, List<AudioClip>> sounds;
    readonly System.Random rng = new System.Random();

    string[] batIds; Art.BatFile batFile; BatKind kind = new BatKind();
    int groundAt, levelAt, batAt, leftHand, pickStyle;
    bool chaseFirst, triggerWas, backWas;

    string ballName = ""; Match match; Mode mode; int style; Shed.Ball delivery; FlightPath path; Plan plan; double clock, pathTime; 
    double gateAngle, gateWidth; const double GATE_R = 18;
    readonly Cricketer[] men = new Cricketer[11]; Cricketer pace, spin; float bowlAt = 9; readonly List<Fielder> fielders = new List<Fielder>(); readonly Vector3[] homes = new Vector3[11];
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

        for (int i = 0; i < 10; i++) men[i] = new Cricketer(i == 9 ? "keeper" : i % 2 == 0 ? "fielder" : "fielder2");
        pace = new Cricketer("pace"); spin = new Cricketer("spin"); spin.Show(false); men[10] = pace;

        bat = new GameObject("Bat").transform;
        batIds = Art.BatIds(); LoadBat();

        board = new GameObject("Board").AddComponent<TextMesh>();
        board.font = Resources.GetBuiltinResource<Font>("LegacyRuntime.ttf");
        board.GetComponent<MeshRenderer>().sharedMaterial = board.font.material;
        board.characterSize = 0.05f; board.fontSize = 90; board.transform.position = new Vector3(4, 3f, 14); board.anchor = TextAnchor.MiddleCenter; board.alignment = TextAlignment.Center;

        sounds = Art.Sounds();
        effects = gameObject.AddComponent<Effects>();
        extras = gameObject.AddComponent<Extras>();
        box = gameObject.AddComponent<Commentary>();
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
        extras.Setup(n => Play(n, 0.6f));
        atmosphere = gameObject.AddComponent<Atmosphere>(); atmosphere.Setup(effects, ball);
        SetUpFieldingAndBowling();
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
        if (Exported.Has(GROUNDS[groundAt])) { surround = null; groundMesh = Exported.Build(GROUNDS[groundAt]); } // the real 3D ground
        else
        {
            surround = Art.Surround(GROUNDS[groundAt]); groundMesh = Art.Ground(GROUNDS[groundAt]);
            if (Camera.main != null) Camera.main.clearFlags = CameraClearFlags.Skybox;
        }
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

    // The models face backwards on Unity's axes, so each is turned to look "away" from where he wants to face.
    void Stand(int i, Vector3 at)
    {
        men[i].root.position = at;
        men[i].root.rotation = Quaternion.LookRotation(new Vector3(at.x, 0, at.z - 0.01f));
    }

    // The bowler whose turn it is, back at the top of the mark.
    void Mark()
    {
        bool slow = Bowlers.STYLES[style].spin;
        men[10] = slow ? spin : pace; spin.Show(slow); pace.Show(!slow);
        bowlAt = slow ? -1.9f : -3.1f;
        men[10].Bowl(bowlAt, Bowlers.STYLES[style].left);
    }

    // ---------- bat powers ----------
    // Hartley V2 and Bentley's 2nd Gen: three sixes in a row and the bat is on fire for the next over.
    // The 2nd Gen goes giant while it is, and its hits blaze purple and blue with fireworks on sixes.
    int sixesRow, fireBalls; float fireworkWait; int fireworksLeft; Vector3 fireworkAt; bool struck;
    static readonly Color PURPLE = new Color(0.54f, 0.17f, 0.89f), BLUE = new Color(0.12f, 0.42f, 1);
    string BatId => batIds[batAt].Trim();
    bool Gen2 => BatId == "bentley2";
    bool CanFire => Gen2 || BatId == "hartley2";
    bool OnFire => CanFire && fireBalls > 0;

    BatKind Held()
    {
        var k = new BatKind { w = kind.w, len = kind.len, power = kind.power, sweet = kind.sweet, weight = kind.weight, boost = kind.boost, spot = kind.spot };
        if (mode.hard) { k.power *= 0.9; k.sweet *= 0.7; } // some challenges make you middle it
        if (!OnFire) return k;
        if (Gen2) { k.w *= 1.4; k.len *= 1.06; k.sweet *= 1.5; k.power *= 1.1; k.boost *= 1.06; }
        else { k.power *= 1.1; k.sweet *= 1.35; k.boost = (k.boost > 0 ? k.boost : 1) * 1.06; }
        return k;
    }

    // Says what to tell the player when the bat catches fire.
    string Stoke(int runs)
    {
        if (!CanFire) return "";
        if (fireBalls > 0) fireBalls--;
        sixesRow = runs == 6 ? sixesRow + 1 : 0;
        if (sixesRow < 3 || fireBalls > 0) return "";
        sixesRow = 0; fireBalls = 6;
        return Gen2 ? "\nGIANT MODE for the next over!" : "\n" + batFile.name + " is ON FIRE for the next over!";
    }

    void Blaze()
    {
        bool giant = OnFire && Gen2 && state != State.Menu;
        bat.localScale = giant ? new Vector3(1.4f, 1.06f, 1.4f) : Vector3.one;
        var trail = ball.GetComponent<TrailRenderer>();
        Color c = Gen2 && struck ? PURPLE : OnFire && struck ? Color.white : new Color(1, 0.48f, 0.11f);
        trail.startColor = c; trail.endColor = Gen2 && struck ? BLUE : c;
        trail.startWidth = struck && (Gen2 || OnFire) ? 0.16f : 0.05f;
        if (OnFire && !Gen2 && state != State.Menu)
            for (int i = 0; i < 2; i++)
                effects.Add(bat.TransformPoint(new Vector3(Random.Range(-0.06f, 0.06f), Random.Range((float)Shed.Physics.YBOT, -0.1f), Random.Range(-0.03f, 0.03f))),
                    new Vector3(Random.Range(-0.1f, 0.1f), Random.Range(0.3f, 0.8f), Random.Range(-0.1f, 0.1f)), Color.white, 0.035f, Random.Range(0.2f, 0.45f), -0.5f);
        if (fireworksLeft > 0 && (fireworkWait -= Time.deltaTime) <= 0)
        {
            fireworkWait = 0.35f; fireworksLeft--;
            effects.Firework(fireworkAt + new Vector3(Random.Range(-8f, 8f), Random.Range(12f, 22f), Random.Range(-5f, 5f)), fireworksLeft % 2 == 0 ? PURPLE : BLUE);
        }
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
        Open(); match = null; mode = null; LoadBat(); ShowRoles(); board.text = ""; extras.Stop(); box.Hush();
        menu.Title("SHED CRICKET");
        menu.Button(0, "Matches", () => List("Matches")); menu.Button(1, "Challenges", () => List("Challenges"));
        menu.Button(2, "Practice", () => List("Practice")); menu.Button(3, "Play with friends", () => List("Friends"));
        menu.Button(4, "Bowl and field", () => List("Bowl and field")); menu.Button(5, "Career", () => CareerPage()); menu.Button(6, "Show off", ShowOff); menu.Button(7, "Settings", Settings);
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

    // Call them out whenever you like, to show someone.
    void ShowOff()
    {
        Open(); menu.Title("Show off");
        menu.Button(0, "Rico time", () => Show(() => extras.Dogs(50)));
        menu.Button(1, "Rover, Rico and Gloria", () => Show(() => extras.Dogs(150)));
        menu.Button(2, "Louis time", () => Show(() => extras.Louis()));
        menu.Button(3, "Bag time", () => Show(() => extras.BagTime()));
        menu.Button(4, "Back", Home);
    }

    void Show(System.Action who)
    {
        groundAt = 1; LoadGround();
        mode = System.Array.Find(Mode.ALL, m => m.id == "nets");
        Begin(1); who();
    }

    void Settings()
    {
        Open(); menu.Title("Settings");
        menu.Button(0, "Bat hand: " + (leftHand == 1 ? "left" : "right"), () => { leftHand = 1 - leftHand; Save(); Settings(); });
        menu.Button(1, "Bat: " + batFile.name, () => Bats(null));
        menu.Button(2, "Crowd noise: " + (crowd.volume > 0 ? "on" : "off"), () => { crowd.volume = crowd.volume > 0 ? 0 : 0.25f; Settings(); });
        menu.Button(5, "Commentary: " + (box.on ? "on" : "off"), () => { box.on = !box.on; box.Hush(); Settings(); });
        menu.Button(3, "Reset where I stand", () => rig.position = new Vector3(-0.42f, 0, 1.05f));
        menu.Button(4, "Back", Home);
    }

    void Pause()
    {
        
        Open(); menu.Title("Paused");
        menu.Button(0, "Keep playing", () => { menu.Clear(); state = State.Ready; if (mode.gates) gateModel.gameObject.SetActive(true); Score(""); });
        menu.Button(1, "Start again", () => Begin(match.cupRound));
        menu.Button(2, match.mode.test && match.innings == 0 ? "Declare" : "Finish now", () =>
        {
            match.Finish();
            if (match.done) { Result(); return; }
            menu.Clear(); state = State.Ready; NewBowler(); Score(match.news);
        });
        menu.Button(3, "Main menu", Home);
    }

    void Result()
    {
        var c = match.Card;
        if (mode.id == "career") { box.Say("innings", 3); CareerGame(c.runs, c.fours + c.sixes); return; }
        Open();
        box.Say(mode.versus || match.target > 0 ? (match.won ? "win" : "lose") : "innings", 3);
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
        Save(); menu.Clear(); extras.Stop(); inRow = 0; hadLouis = false; fireBalls = 0; sixesRow = 0; struck = false;
        match = new Match(mode, LEVEL_IDS[levelAt], chaseFirst && mode.versus, rng, cupRound);
        NewBowler(); if (mode.gates) NewGate();
        ShowRoles(); if (mode.bowling) BatterReady();
        state = State.Ready;
        Score(mode.bowling ? "Left stick: aim. A: pace or spin.\nHold the trigger, swing, let go" : mode.catching ? "Hands ready!" : "Pull the trigger when ready");
        box.Say(match.target > 0 ? "chase" : "hello", 2, "at." + GROUNDS[groundAt]);
    }

    void NewBowler()
    {
        style = mode.style >= 0 ? mode.style : mode.pick ? pickStyle : rng.Next(Bowlers.STYLES.Length);
        SetField(Bowlers.STYLES[style].spin);
        Mark();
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
        string top = mode.catching ? "Catches " + c.runs + "   drops " + c.wickets + " of 3\n" + line : null;
        if (top != null) { board.text = top; return; }
        top = c.runs + "/" + c.wickets + "   " + c.Overs + (c.maxBalls < 100000 ? " of " + (c.maxBalls / 6) + "." + (c.maxBalls % 6) : "") + " overs";
        if (mode.players > 1) top = "Player " + (match.player + 1) + ":  " + top;
        if (match.target > 0) top += "\nNeed " + System.Math.Max(0, match.target - c.runs) + " from " + (c.maxBalls - c.balls);
        if (mode.round) top += "\n" + match.lit.Count + " of 8 parts";
        if (mode.gates) top += "\nThrough the gate: " + match.gateHits;
        if (mode.bowling) { board.text = top + "\n" + (spinning ? "Spin" : "Pace") + (ballName == "" ? "" : "  (last: " + ballName + ")") + "\n" + line; return; }
        board.text = top + "\nBatter " + c.batterRuns + " (" + c.batterBalls + ")   4s " + c.fours + "   6s " + c.sixes + "\nBowling: " + Bowlers.STYLES[style].name + (ballName == "" ? "" : "  (last: " + ballName + ")") + "\n" + line;
    }

    void StartBall()
    {
        for (int i = 0; i < 10; i++) { Stand(i, homes[i]); men[i].Play("ready"); }
        Mark();
        state = State.RunUp; ball.position = new Vector3(0, -5, 0); Score("");
    }

    void Release()
    {
        var d = Bowlers.Choose(style, Shed.Physics.LEVELS[LEVEL_IDS[levelAt]], rng);
        int faced = match.Card.balls;
        if (mode.id == "express") d.speed *= 1.45 + faced * 0.02;
        if (mode.id == "spinweb") { d.turn *= 2.4; d.speed *= 1.14; }
        if (mode.id == "rearguard") d.speed *= 1.06 + faced * 0.003;
        if (mode.id == "survival") d.speed *= 1.04 + System.Math.Min(0.55, faced * 0.012);
        var from = new V3(d.left ? -0.7 : 0.7, 2.15, -18.9);
        delivery = new Shed.Ball(from, Shed.Physics.SolveDelivery(from, d), d);
        ball.position = ToUnity(from); ball.GetComponent<TrailRenderer>().Clear();
        clock = 0; state = State.Bowled; ballName = d.name; struck = false;
    }

    void Finish(int runs, bool isOut, string words, double metres = 0, int part = -1)
    {
        if (isOut) for (int i = 0; i < 10; i++) men[i].Play("cheer");
        int who = match.player, innings = match.innings;
        string fired = mode.id == "career" ? "" : Stoke(runs); // no bat powers in a career
        int had = match.Card.batterRuns; var card = match.Card;
        bool overEnd = match.Ball(runs, isOut, metres, part);
        if (match.done) { extras.Stop(); Result(); return; }
        if (!mode.bowling && !mode.catching) Celebrate(had, isOut ? 0 : card.batterRuns, runs, isOut);
        state = State.Ready;
        atmosphere.Cheer(runs == 6 || isOut ? 1 : runs == 4 ? 0.7f : 0, isOut ? "OUT!" : runs == 6 ? "SIX!" : runs == 4 ? "FOUR!" : match.Card.runs + "/" + match.Card.wickets);
        Call(words, runs, isOut, had, card.batterRuns, overEnd);
        if (!mode.bowling && !mode.catching && (overEnd || who != match.player)) NewBowler();
        if (mode.gates) NewGate();
        if (mode.bowling) BatterReady();
        Score(words + fired + (who != match.player ? "\nPlayer " + (match.player + 1) + ", your turn" : overEnd ? "\nNew over" : ""));
        if (innings != match.innings) { SetField(Bowlers.STYLES[style].spin); Score(match.news); }
    }

    // What the box says about the ball just gone.
    void Call(string words, int runs, bool isOut, int had, int now, bool overEnd)
    {
        if (mode.catching) { box.Say(isOut ? "drop" : "catch", 2); return; }
        if (isOut) box.Say(words.Contains("Caught") ? "caught" : words.Contains("own stumps") ? "hitwicket" : words.Contains("Played") ? "playedon" : "bowled", 3, "x.out");
        else if ((had < 100 && now >= 100) || (had < 50 && now >= 50)) box.Say(now >= 100 ? "hundred" : "fifty", 3, "x.fifty");
        else if (runs == 6) box.Say("six", 3, "x.six");
        else if (runs == 4) box.Say("four", 2, "x.four");
        else if (overEnd) box.Say("over", 1, "x.over");
        else if (words == "Dot ball") box.Say("miss", 1, "x.miss");
        else if (Random.value < 0.5f) box.Say(runs == 0 ? "dot" : runs == 1 ? "one" : runs == 2 ? "two" : "three", 0);
    }

    void Celebrate(int had, int now, int runs, bool isOut)
    {
        inRow = runs >= 4 && !isOut ? inRow + 1 : 0;
        if (had < 200 && now >= 200) extras.BagTime();
        else if (GROUNDS[groundAt] == "orroroo" && ((had < 50 && now >= 50) || (had < 100 && now >= 100) || (had < 150 && now >= 150))) extras.Dogs(now);
        else if (inRow >= 3 && !hadLouis && !extras.On) { hadLouis = true; extras.Louis(); }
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
        hand.TryGetFeatureValue(CommonUsages.primaryButton, out var aButton);

        float dt = Mathf.Min(Time.deltaTime, 0.05f);
        V3 h = ToGame(batAt); Q4 q = ToGame(turned);

        pointer.gameObject.SetActive(state == State.Menu);
        bat.gameObject.SetActive(menu.title == "Bats" || (state != State.Menu && !Bowling && !Catching));
        if (state == State.Menu)
        {
            var aim = rig.rotation * rot * Vector3.forward;
            pointer.SetPositionAndRotation(world + aim, rig.rotation * rot);
            menu.Point(world, aim, pressed);
        }
        else
        {
            if (move.magnitude > 0.3f && !Bowling && !Catching)
            {
                var p = rig.position + new Vector3(move.x, 0, move.y) * (dt * 0.8f);
                rig.position = new Vector3(Mathf.Clamp(p.x, -1.5f, 1), 0, Mathf.Clamp(p.z, -0.3f, 2.2f));
            }
            if (backPressed && (state == State.Ready || Catching)) Pause();
            else if (Catching) CatchStep(dt);
            else if (Bowling && state == State.Ready) AimStep(dt, world, trigger, move.magnitude > 0.2f ? move : Vector2.zero, aButton);
            else if (Bowling && state == State.Bowled) DefendStep(dt);
            else if (state == State.Ready) { if (pressed) StartBall(); }
            else if (state == State.RunUp) RunUp(dt);
            else if (state == State.Bowled) { if (dt > 0 && hadLast) StepBall(dt, h, q, turned); }
            else if (state == State.Hit) Follow(dt);
        }
        Blaze();
        BatterSwing(dt);
        if (!Bowling && !Catching && (state == State.RunUp || state == State.Bowled || state == State.Hit))
        {
            bowlAt = Mathf.Min(1, bowlAt + dt);
            men[10].Bowl(bowlAt, Bowlers.STYLES[style].left);
        }
        for (int i = 0; i < 10; i++) men[i].Tick(dt);
        lastHand = h; lastQ = q; lastRot = turned; hadLast = true;
    }

    void RunUp(float dt)
    {
        if (bowlAt >= 0) Release();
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
        var held = Held();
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
            pathTime = 0; state = State.Hit; struck = true; ball.GetComponent<TrailRenderer>().Clear();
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
            float gone = (float)(pathTime / System.Math.Max(0.3, plan.t));
            if (plan.fielder < 10) // the bowler finishes his action first
            {
                var man = men[plan.fielder];
                man.root.position = Vector3.Lerp(start, spot, gone);
                var going = spot - start;
                if (gone < 1 && going.sqrMagnitude > 1) { man.root.rotation = Quaternion.LookRotation(new Vector3(-going.x, 0, -going.z)); man.Play("run"); }
                else man.Play(plan.p.y > 1.5 ? "high" : plan.p.y > 0.6 ? "mid" : "low");
            }
        }
        // Nothing is shown until it reaches the rope or they get it back.
        double end = fielded ? System.Math.Max(plan.t + 0.8, plan.runs * Fielding.RUN_TIME) : stop + 0.2;
        if (pathTime < end) return;
        int part = (int)((System.Math.Atan2(plan.fielder >= 0 ? plan.p.x : path.pts[plan.i].x, -(plan.fielder >= 0 ? plan.p.z : path.pts[plan.i].z)) + System.Math.PI) / (System.Math.PI / 4)) % 8;
        if (plan.type == "six" && Gen2) { fireworkAt = ToUnity(path.pts[path.pts.Count - 1]); fireworksLeft = 5; fireworkWait = 0; }
        if (plan.type == "gate") Finish(plan.runs, false, plan.runs > 0 ? "Through the gate!" : "Missed the gate");
        else if (plan.type == "six") { oneShot.PlayOneShot(Resources.Load<AudioClip>("audio/cheer")); Finish(6, false, "SIX!  " + Mathf.RoundToInt((float)path.carry) + " m", path.carry, part); }
        else if (plan.type == "four") { oneShot.PlayOneShot(Resources.Load<AudioClip>("audio/cheer"), 0.7f); Finish(4, false, "FOUR!", 0, part); }
        else if (plan.type == "caught") Finish(0, true, "OUT! Caught");
        else if (plan.type == "stumps") { Play("stumps"); Finish(0, true, "OUT! Played on"); }
        else Finish(plan.runs, false, plan.runs == 0 ? "No run" : plan.runs == 1 ? "1 run" : plan.runs + " runs", 0, part);
    }
}
