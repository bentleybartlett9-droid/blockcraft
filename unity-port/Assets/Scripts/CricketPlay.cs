// Catching, and you bowling.
//
// Catching: get a hand to the ball. Three drops and it is over.
// Bowling: left stick moves the ring where you want it to land, A swaps pace and spin.
// Hold the trigger, swing your arm over and let go.
using System.Collections.Generic;
using Shed;
using UnityEngine;
using UnityEngine.XR;

public partial class CricketGame
{
    // ---------- catching ----------
    Transform leftGlove, rightGlove;
    Vector3 flyP, flyV; float waitThrow; bool flying;

    bool Catching => mode != null && (mode.id == "slips" || mode.id == "high") && state != State.Menu;
    bool Bowling => mode != null && mode.bowling && state != State.Menu;

    void Throw()
    {
        bool high = mode.id == "high";
        int level = levelAt;
        var chest = head.position + new Vector3(0, -0.35f, 0);
        var target = chest + rig.rotation * new Vector3(Random.Range(-0.7f, 0.7f), Random.Range(-0.5f, 0.45f), 0.25f);
        float seconds = high ? Random.Range(3f, 3.8f) : Mathf.Lerp(0.85f, 0.42f, level / 4f);
        flyP = high ? new Vector3(Random.Range(-8f, 8f), 1, Random.Range(25f, 40f)) : new Vector3(Random.Range(-0.3f, 0.3f), 1, 9);
        flyV = (target - flyP) / seconds + new Vector3(0, 4.9f * seconds, 0);
        ball.GetComponent<TrailRenderer>().Clear(); ball.position = flyP; flying = true;
        Play(high ? "crack" : "tap");
    }

    void CatchStep(float dt)
    {
        foreach (var pair in new[] { (leftGlove, XRNode.LeftHand), (rightGlove, XRNode.RightHand) })
        {
            var d = InputDevices.GetDeviceAtXRNode(pair.Item2);
            if (d.TryGetFeatureValue(CommonUsages.devicePosition, out var p)) pair.Item1.position = rig.TransformPoint(p);
        }
        if (!flying)
        {
            if ((waitThrow -= dt) <= 0) Throw();
            return;
        }
        var before = flyP;
        flyV += Vector3.down * (9.81f * dt);
        flyP += flyV * dt;
        ball.position = flyP;
        float reach = Mathf.Lerp(0.2f, 0.1f, levelAt / 4f);
        bool got = false;
        var hands = new[] { (leftGlove, XRNode.LeftHand), (rightGlove, XRNode.RightHand) };
        for (int i = 0; i <= 6 && !got; i++) // in small steps, so a fast one cannot jump past the hand
        {
            var at = Vector3.Lerp(before, flyP, i / 6f);
            foreach (var pair in hands)
            {
                if (Vector3.Distance(at, pair.Item1.position) > reach) continue;
                got = true;
                var d = InputDevices.GetDeviceAtXRNode(pair.Item2);
                if (d.isValid) d.SendHapticImpulse(0, 1, 0.1f);
            }
        }
        if (!got && flyP.y > 0.05f && Vector3.Dot(flyP - head.position, rig.forward) > -1.2f) return;
        flying = false; waitThrow = 1.4f;
        if (got) Play("glove");
        Finish(got ? 1 : 0, !got, got ? "Caught it!" : "Dropped!");
    }

    // ---------- bowling ----------
    Transform ring, batterBat;
    Cricketer batter;
    bool spinning, holding, aWas; float ringLength = 6, ringLine = 0.08f, swingAt = -1;
    readonly Queue<(Vector3 at, float time)> trail = new Queue<(Vector3, float)>();
    bool played; // has the computer batter had their go at this ball

    void SetUpFieldingAndBowling()
    {
        leftGlove = Art.Shape(PrimitiveType.Sphere, Vector3.zero, new Vector3(0.14f, 0.16f, 0.08f), new Color(0.75f, 0.45f, 0.2f));
        rightGlove = Art.Shape(PrimitiveType.Sphere, Vector3.zero, new Vector3(0.14f, 0.16f, 0.08f), new Color(0.75f, 0.45f, 0.2f));
        ring = Art.Shape(PrimitiveType.Cylinder, Vector3.zero, new Vector3(0.5f, 0.004f, 0.5f), Color.yellow);
        batter = new Cricketer("fielder");
        batterBat = new GameObject("BatterBat").transform;
        Art.BuildBat(Art.LoadBat("classic"), batterBat);
        ShowRoles();
    }

    // Put the right people and things out for what is being played, and stand the player in the right place.
    void ShowRoles()
    {
        bool bowl = mode != null && mode.bowling && match != null, grab = mode != null && (mode.id == "slips" || mode.id == "high") && match != null;
        ring.gameObject.SetActive(bowl); batter.Show(bowl); batterBat.gameObject.SetActive(bowl);
        leftGlove.gameObject.SetActive(grab); rightGlove.gameObject.SetActive(grab);
        for (int i = 0; i < 10; i++) men[i].Show(!grab);
        pace.Show(!bowl && !grab && !Bowlers.STYLES[style].spin); spin.Show(!bowl && !grab && Bowlers.STYLES[style].spin);
        rig.rotation = Quaternion.Euler(0, bowl ? 180 : 0, 0);
        rig.position = bowl ? new Vector3(0.6f, 0, 19.6f) : new Vector3(-0.42f, 0, 1.05f);
        holding = false; flying = false; waitThrow = 1.5f; swingAt = -1;
    }

    void BatterReady()
    {
        batter.root.position = new Vector3(-0.4f, 0, 1.15f);
        batter.root.rotation = Quaternion.Euler(0, 20, 0);
        batter.Play("ready");
        batterBat.SetPositionAndRotation(new Vector3(-0.2f, 0.85f, 0.95f), Quaternion.Euler(20, 0, 0));
        swingAt = -1;
    }

    void AimStep(float dt, Vector3 hand, bool trigger, Vector2 stick, bool a)
    {
        // Seen from the bowler's end, left and right are the other way round.
        ringLine = Mathf.Clamp(ringLine - stick.x * dt * 0.6f, -0.5f, 0.6f);
        ringLength = Mathf.Clamp(ringLength - stick.y * dt * 4, 1.2f, 10.5f);
        ring.position = new Vector3(ringLine, 0.012f, ringLength);
        if (a && !aWas) { spinning = !spinning; Score((spinning ? "Spin" : "Pace") + ". Hold the trigger, swing, let go"); }
        aWas = a;
        ball.position = hand;
        if (trigger && !holding) { holding = true; trail.Clear(); }
        if (!holding) return;
        trail.Enqueue((hand, Time.time));
        while (trail.Count > 6) trail.Dequeue();
        if (trigger) return;
        holding = false;
        var first = trail.Peek();
        float time = Time.time - first.time;
        if (time <= 0) return;
        var swing = (hand - first.at) / time;
        if (swing.magnitude < 1.5f) { Score("Swing your arm faster, then let go"); return; }
        Send(hand, swing);
    }

    void Send(Vector3 hand, Vector3 swing)
    {
        var level = Shed.Physics.LEVELS[LEVEL_IDS[levelAt]];
        double kmhish = swing.magnitude * 5.5;
        var d = new Delivery
        {
            speed = spinning ? System.Math.Max(15, System.Math.Min(26, kmhish * 0.7)) : System.Math.Max(18, System.Math.Min(42, kmhish)),
            length = System.Math.Max(1, System.Math.Min(12, ringLength - swing.y * 0.5 + Random.Range(-0.5f, 0.5f))),
            line = ringLine + Random.Range(-0.1f, 0.1f),
            swing = spinning ? 0 : Random.Range(-3f, 3f) * level.bend,
            turn = spinning ? (Random.value < 0.5f ? -2.6f : 2.6f) * level.rip : Random.Range(-0.4f, 0.4f),
            keep = spinning ? 0.82 : 0.9, spin = spinning,
        };
        if (spinning) d.line -= d.turn * 0.035;
        var from = ToGame(hand);
        delivery = new Shed.Ball(from, Shed.Physics.SolveDelivery(from, d), d);
        ballName = Mathf.RoundToInt((float)d.speed * 3.6f) + " km/h";
        played = false; clock = 0; state = State.Bowled; struck = false;
        ball.GetComponent<TrailRenderer>().Clear();
        Score("");
    }

    // The ball on its way to the computer batter.
    void DefendStep(float dt)
    {
        int steps = Mathf.Max(1, Mathf.CeilToInt(dt * 240)); double step = dt / steps;
        V3 p0 = delivery.p;
        bool bounced = delivery.bounced;
        for (int i = 0; i < steps; i++) Shed.Physics.StepDelivery(delivery, step);
        if (delivery.bounced && !bounced) Play("bounce", 0.6f);
        clock += dt;
        ball.position = ToUnity(delivery.p);
        if (!played && delivery.p.z > -1.4)
        {
            played = true;
            if (BatterPlays()) return;
        }
        if (Shed.Physics.HitsStumps(p0, delivery.p)) { Play("stumps"); BatterReady(); Finish(0, true, "BOWLED!"); }
        else if (delivery.p.z > 2 || clock > 5) { BatterReady(); Finish(0, false, "Dot ball"); }
    }

    // True if the bat found it.
    bool BatterPlays()
    {
        double wide = System.Math.Abs(delivery.p.x), high = delivery.p.y, speed = delivery.v.Length, length = ringLength;
        if (wide > 0.9 || high > 2) return false;
        swingAt = 0;
        double[] skill = { 0.6, 0.7, 0.78, 0.86, 0.92 };
        double meet = skill[levelAt] - System.Math.Max(0, speed - 28) * 0.012;
        if (length < 2.6) meet -= 0.22; // yorkers
        if (length > 5 && length < 8) meet -= 0.08; // a good length
        if (delivery.bounced && System.Math.Abs(delivery.turn) > 1.5) meet -= 0.08;
        if (rng.NextDouble() > meet) return false;
        double loose = (length > 3 && length < 5) || length > 9 || wide > 0.45 ? 1 : 0.7; // bad balls get hit harder
        double pace_ = (8 + rng.NextDouble() * 24) * loose * (0.8 + levelAt * 0.07), az = (rng.NextDouble() * 2 - 1) * 2.4, up = rng.NextDouble() * rng.NextDouble() * 0.8;
        var v = new V3(System.Math.Sin(az) * System.Math.Cos(up) * pace_, System.Math.Sin(up) * pace_, -System.Math.Cos(az) * System.Math.Cos(up) * pace_);
        path = Shed.Physics.SimulatePath(delivery.p, v, false, new V3(0, 0, 0));
        plan = Fielding.PlanIt(path, fielders, LEVEL_IDS[levelAt], rng.NextDouble);
        pathTime = 0; state = State.Hit; struck = true;
        Play(pace_ > 22 ? "crack" : "bat");
        return true;
    }

    void BatterSwing(float dt)
    {
        if (swingAt < 0 || !Bowling) return;
        swingAt += dt;
        float k = Mathf.Clamp01(swingAt / 0.3f);
        batterBat.rotation = Quaternion.Euler(Mathf.Lerp(20, -110, k), 0, 0);
    }
}
