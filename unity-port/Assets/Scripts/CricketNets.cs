// A practice net: put this on an empty object in an empty scene and press Play (or build to the Quest).
// It makes the ground, pitch, stumps, ball and bat itself out of simple shapes.
// Right trigger: bowl the next ball. The bat is in your right hand.
using System.Collections.Generic;
using Shed;
using UnityEngine;
using UnityEngine.XR;

public class CricketNets : MonoBehaviour
{
    [Tooltip("rookie, club, pro, legend or insane")] public string level = "rookie";
    [Tooltip("How the bat sits in your hand. Turn these until it feels like the browser game.")] public Vector3 gripAngle = new Vector3(-45, 0, 0);
    public Vector3 standAt = new Vector3(-0.42f, 0, 1.05f);

    enum State { Waiting, Bowled, Hit }
    State state = State.Waiting;
    Transform rig, bat, ball;
    TextMesh board;
    Shed.Ball delivery;
    FlightPath path;
    double pathTime, clock;
    bool triggerWas;
    V3 lastHand; Q4 lastQ; bool hadLast;
    Quaternion lastRot;

    // The game's axes and Unity's differ only in which way z points.
    static Vector3 ToUnity(V3 v) => new Vector3((float)v.x, (float)v.y, (float)-v.z);
    static V3 ToGame(Vector3 v) => new V3(v.x, v.y, -v.z);
    static Q4 ToGame(Quaternion q) => new Q4(-q.x, -q.y, q.z, q.w);

    Transform Shape(PrimitiveType type, string name, Vector3 pos, Vector3 size, Color colour, Transform parent = null)
    {
        var o = GameObject.CreatePrimitive(type);
        o.name = name; Destroy(o.GetComponent<Collider>());
        o.transform.SetParent(parent, false);
        o.transform.localPosition = pos; o.transform.localScale = size;
        o.GetComponent<Renderer>().material.color = colour;
        return o.transform;
    }

    void Start()
    {
        var subsystems = new List<XRInputSubsystem>();
        SubsystemManager.GetSubsystems(subsystems);
        foreach (var s in subsystems) s.TrySetTrackingOriginMode(TrackingOriginModeFlags.Floor);

        rig = new GameObject("Rig").transform; rig.position = standAt;
        if (Camera.main != null) { Camera.main.transform.SetParent(rig, false); Camera.main.nearClipPlane = 0.05f; }

        Shape(PrimitiveType.Cube, "Grass", new Vector3(0, -0.06f, 10), new Vector3(130, 0.1f, 130), new Color(0.22f, 0.45f, 0.18f));
        Shape(PrimitiveType.Cube, "Pitch", new Vector3(0, -0.005f, 10.06f), new Vector3(3.05f, 0.01f, 20.12f), new Color(0.72f, 0.62f, 0.42f));
        foreach (float z in new[] { 0f, (float)Shed.Physics.PITCH })
            for (int i = -1; i <= 1; i++)
                Shape(PrimitiveType.Cylinder, "Stump", new Vector3(i * 0.095f, 0.355f, z), new Vector3(0.038f, 0.355f, 0.038f), new Color(0.93f, 0.85f, 0.6f));

        ball = Shape(PrimitiveType.Sphere, "Ball", new Vector3(0, -5, 0), Vector3.one * (float)(2 * Shed.Physics.BALL_R), new Color(0.75f, 0.06f, 0.05f));
        var trail = ball.gameObject.AddComponent<TrailRenderer>();
        trail.time = 0.6f; trail.startWidth = 0.05f; trail.endWidth = 0; trail.material = ball.GetComponent<Renderer>().material;

        bat = new GameObject("Bat").transform;
        double len = Shed.Physics.YTOP - Shed.Physics.YBOT;
        Shape(PrimitiveType.Cube, "Blade", new Vector3(0, (float)(Shed.Physics.YTOP + Shed.Physics.YBOT) / 2, 0.007f),
            new Vector3((float)Shed.Physics.BX * 2, (float)len, 0.054f), new Color(0.9f, 0.8f, 0.55f), bat);
        Shape(PrimitiveType.Cylinder, "Handle", new Vector3(0, 0.02f, 0), new Vector3(0.032f, 0.155f, 0.032f), Color.black, bat);

        board = new GameObject("Board").AddComponent<TextMesh>();
        board.transform.position = new Vector3(3.5f, 2.4f, 14); board.characterSize = 0.07f; board.fontSize = 90;
        board.font = Resources.GetBuiltinResource<Font>("LegacyRuntime.ttf");
        board.GetComponent<MeshRenderer>().sharedMaterial = board.font.material;
        board.anchor = TextAnchor.MiddleCenter; board.alignment = TextAlignment.Center;
        board.text = "Pull the right trigger to bowl";
    }

    void Bowl()
    {
        var L = Shed.Physics.LEVELS[level];
        var d = new Delivery
        {
            speed = System.Math.Max(14.5, Random.Range(35f, 39f) * L.pace), length = Random.Range(4f, 7.5f), line = Random.Range(-0.05f, 0.3f),
            swing = Random.Range(-2.2f, 2.8f) * L.pace * L.bend, turn = Random.Range(-0.4f, 0.4f), keep = 0.9
        };
        var release = new V3(0.7, 2.15, -18.9);
        delivery = new Shed.Ball(release, Shed.Physics.SolveDelivery(release, d), d);
        ball.position = ToUnity(release);
        ball.GetComponent<TrailRenderer>().Clear();
        state = State.Bowled; clock = 0; board.text = "";
    }

    void Update()
    {
        var hand = InputDevices.GetDeviceAtXRNode(XRNode.RightHand);
        Vector3 pos = new Vector3(0.25f, 0.9f, 0.25f); Quaternion rot = Quaternion.identity; bool trigger = false;
        if (hand.isValid)
        {
            hand.TryGetFeatureValue(CommonUsages.devicePosition, out pos);
            hand.TryGetFeatureValue(CommonUsages.deviceRotation, out rot);
            hand.TryGetFeatureValue(CommonUsages.triggerButton, out trigger);
        }
        var world = rig.TransformPoint(pos);
        var turned = rig.rotation * rot * Quaternion.Euler(gripAngle);
        bat.SetPositionAndRotation(world, turned);
        if (trigger && !triggerWas && state != State.Bowled) Bowl();
        triggerWas = trigger;

        float dt = Mathf.Min(Time.deltaTime, 0.05f);
        V3 h = ToGame(world); Q4 q = ToGame(turned);
        if (state == State.Bowled && dt > 0 && hadLast) StepBall(dt, h, q, turned);
        else if (state == State.Hit) Follow(dt);
        lastHand = h; lastQ = q; lastRot = turned; hadLast = true;
    }

    void StepBall(float dt, V3 h, Q4 q, Quaternion turned)
    {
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
        for (int i = 0; i < steps; i++) Shed.Physics.StepDelivery(delivery, step);
        clock += dt;

        var hit = Shed.Physics.BatContact(p0, delivery.p, delivery.v, lastHand, lastQ, h, q, batV, batW, dt, Shed.Physics.LEVELS[level], new BatKind());
        if (hit != null)
        {
            path = Shed.Physics.SimulatePath(hit.p, hit.v, false, hit.spin);
            pathTime = 0; state = State.Hit;
            Buzz(hit.edge ? 0.4f : 0.4f + 0.6f * (float)hit.quality);
            return;
        }
        ball.position = ToUnity(delivery.p);
        if (Shed.Physics.HitsStumps(p0, delivery.p)) { board.text = "BOWLED!"; state = State.Waiting; }
        else if (delivery.p.z > 2 || clock > 5) { board.text = "Missed"; state = State.Waiting; }
    }

    void Follow(float dt)
    {
        pathTime += dt;
        int i = (int)(pathTime / Shed.Physics.PATH_DT);
        if (i >= path.pts.Count - 1)
        {
            ball.position = ToUnity(path.pts[path.pts.Count - 1]);
            string metres = Mathf.RoundToInt((float)path.carry) + " m";
            board.text = path.end == "six" ? "SIX!\n" + metres : path.end == "four" ? "FOUR!" : path.end == "stumps" ? "PLAYED ON!" : metres;
            state = State.Waiting;
            return;
        }
        ball.position = ToUnity(V3.Lerp(path.pts[i], path.pts[i + 1], pathTime / Shed.Physics.PATH_DT - i));
    }

    void Buzz(float strength)
    {
        var hand = InputDevices.GetDeviceAtXRNode(XRNode.RightHand);
        if (hand.isValid) hand.SendHapticImpulse(0, Mathf.Clamp01(strength), 0.08f);
    }
}
