// Bowlers, fielding and scoring, carried over from the browser game. No Unity in here.
using System;
using System.Collections.Generic;
using System.Linq;

namespace Shed
{
    public class Fielder { public double x, z; public string role = "field"; }

    public class Plan { public string type; public int runs, fielder = -1, i; public double t, stretch; public V3 p; public bool air, dropped; }

    public static class Fielding
    {
        public const double RUN_TIME = 2, THROW = 0.9;
        static readonly Dictionary<string, double[]> L = new Dictionary<string, double[]>
        { // run, fly, react, reach, hands, drop (-1: none)
            { "rookie", new[] { 4.7, 3.2, 0.68, 0.4, 0.4, 0.6 } }, { "club", new[] { 5.2, 3.7, 0.58, 0.45, 0.55, -1 } }, { "pro", new[] { 6.2, 4.8, 0.46, 0.6, 0.72, -1 } },
            { "legend", new[] { 6.8, 5.8, 0.38, 0.8, 0.9, -1 } }, { "insane", new[] { 7.3, 6.6, 0.3, 0.95, 0.97, -1 } },
        };
        public static double RunSpeed(string level) => L[level][0];

        // Who gets to the ball first? Runs are how long it takes them: one for every `per` seconds, three at most.
        public static Plan PlanIt(FlightPath path, IList<Fielder> fielders, string level, Func<double> random, double per = RUN_TIME)
        {
            var l = L[level]; double runG = l[0], fly = l[1], reactB = l[2], reachB = l[3], hands = l[4]; bool hasDrop = l[5] >= 0;
            var pts = path.pts; Plan found = null;
            for (int i = 1; i < pts.Count && found == null; i++)
            {
                V3 p = pts[i]; double t = i * Physics.PATH_DT;
                if (p.y > 2.4) continue;
                bool air = path.air[i];
                double run = air ? fly : runG, best = double.PositiveInfinity;
                for (int idx = 0; idx < fielders.Count; idx++)
                {
                    var f = fielders[idx];
                    double react = f.role == "keeper" ? 0.14 : f.role == "bowler" ? reactB + 0.2 : reactB, reach = f.role == "keeper" ? 1.0 : reachB;
                    if (t < react * 0.8) continue;
                    double d = Math.Sqrt((p.x - f.x) * (p.x - f.x) + (p.z - f.z) * (p.z - f.z)), slack = d - reach - run * Math.Max(0, t - react);
                    if (slack <= 0 && slack < best) { best = slack; found = new Plan { fielder = idx, i = i, t = t, p = p, air = air, stretch = d / (reach + run * Math.Max(0, t - react)) }; }
                }
            }
            if (found == null)
            {
                if (path.end != "rest") return new Plan { type = path.end, runs = path.end == "six" ? 6 : path.end == "four" ? 4 : 0, i = pts.Count - 1, t = (pts.Count - 1) * Physics.PATH_DT };
                V3 p = pts[pts.Count - 1];
                var ds = fielders.Select(f => Math.Sqrt((p.x - f.x) * (p.x - f.x) + (p.z - f.z) * (p.z - f.z))).ToList();
                int idx = ds.IndexOf(ds.Min());
                found = new Plan { fielder = idx, i = pts.Count - 1, t = Math.Max(pts.Count * Physics.PATH_DT, 0.4 + ds[idx] / runG), p = p, air = path.air[pts.Count - 1], stretch = 0 };
            }
            if (found.air)
            {
                double chance = hands, speed = path.speed[found.i];
                if (!hasDrop && speed > 24) chance -= (speed - 24) * 0.03;
                if (!hasDrop && found.stretch > 0.85) chance -= 0.2;
                if (!hasDrop && fielders[found.fielder].role == "bowler") chance -= 0.25;
                if (random() < chance) { found.type = "caught"; return found; }
                found.dropped = true;
            }
            double home = found.t + (found.dropped ? 1.4 : found.t > 1.2 ? THROW * Math.Min(1, (found.t - 1.2) / 0.8) : 0);
            found.type = "fielded"; found.runs = (int)Math.Min(3, Math.Max(0, Math.Floor(home / per)));
            return found;
        }

        // Where the field stands: angle (degrees) and metres from the batter.
        public static readonly double[][] PACE = { new[] { 25.0, 30 }, new[] { 60.0, 27 }, new[] { 95.0, 27 }, new[] { 150.0, 48 }, new[] { -22.0, 30 }, new[] { -62.0, 28 }, new[] { -95.0, 56 }, new[] { -145.0, 48 }, new[] { 18.0, 62 } };
        public static readonly double[][] SPIN = { new[] { 25.0, 58 }, new[] { 62.0, 27 }, new[] { 95.0, 27 }, new[] { 140.0, 22 }, new[] { -22.0, 60 }, new[] { -62.0, 28 }, new[] { -95.0, 56 }, new[] { -140.0, 30 }, new[] { 68.0, 60 } };
    }

    public static class Bowlers
    {
        // The browser game's seventeen. The first six keep the places the challenges ask for.
        public static readonly (string id, string name, bool spin, double speed, double turn, bool left, string balls)[] STYLES =
        {
            ("express", "Express pace", false, 1.2, 1, false, "good good heavy bouncer bouncer yorker yorker full"),
            ("fast", "Fast", false, 1.1, 1, false, "good good full yorker bouncer bouncer out reverse slowbounce"),
            ("swing", "Swing", false, 0.97, 1, false, "out out in in full good yorker offcut"),
            ("medium", "Medium", false, 0.87, 1, false, "good full slower slower legcut legcut offcut yorker slowbounce"),
            ("off", "Off spin", true, 1, 1, false, "offbreak offbreak offbreak offbreak offbreak offbreak topspin arm"),
            ("leg", "Leg spin", true, 0.93, 1.15, false, "legbreak legbreak legbreak legbreak legbreak googly googly slider topspin flipper"),
            ("leftfast", "Left-arm fast", false, 1.08, 1, true, "across across in in good bouncer yorker"),
            ("leftswing", "Left-arm swing", false, 0.95, 1, true, "in in in out across full yorker offcut"),
            ("seam", "Seam", false, 1.01, 1, false, "wobble wobble wobble heavy heavy good legcut full"),
            ("cutter", "Cutters", false, 0.92, 1, false, "legcut legcut offcut offcut slower knuckle yorker"),
            ("death", "Yorkers and slower balls", false, 1.04, 1, false, "yorker yorker yorker wideyork wideyork slower knuckle slowbounce"),
            ("finger", "Finger spin", true, 1.05, 1, true, "finger finger finger finger finger finger under arm"),
            ("quick", "Fast spin", true, 1.22, 0.95, false, "legbreak legbreak legbreak googly googly googly flipper topspin"),
            ("mystery", "Mystery spin", true, 1.04, 1, false, "offbreak offbreak offbreak doosra doosra carrom carrom carrom flipper topspin"),
            ("leftwrist", "Left-arm wrist spin", true, 0.95, 1.15, true, "wrist wrist wrist wrist wrongun wrongun wrongun topspin flipper"),
            ("flight", "Flight and drift", true, 0.93, 1.1, false, "drifter drifter drifter drifter loop loop loop topspin arm"),
            ("darts", "Flat darts", true, 1.18, 0.82, false, "offbreak offbreak offbreak offbreak offbreak skid under"),
        };

        public static Delivery Choose(int style, Level level, Random rng) => Choose(style, level, rng.NextDouble);

        public static Delivery Choose(int style, Level level, Func<double> random)
        {
            var s = STYLES[style]; double off = 1; // +1: a right-handed batter
            double R(double a, double b) => a + random() * (b - a);
            double Either() => random() < 0.5 ? -1 : 1;
            var balls = s.balls.Split(' ');
            string type = balls[(int)(random() * balls.Length)];
            Delivery d;
            if (!s.spin)
            {
                if (type == "slowbounce" && level.pace < 0.7) type = "slower";
                d = new Delivery { speed = R(35, 39), length = R(5.5, 7.5), line = off * R(-0.05, 0.3), swing = off * R(-2.2, 2.8), turn = R(-0.4, 0.4) };
                switch (type)
                {
                    case "full": d.name = "Full ball"; d.length = R(3, 4.5); break;
                    case "out": d.name = "Outswinger"; d.swing = off * R(6.8, 8.6); d.length = R(4, 6); d.line = off * R(0.05, 0.4); break;
                    case "in": d.name = "Inswinger"; d.swing = -off * R(6.8, 8.6); d.length = R(4, 6); d.line = off * R(-0.08, 0.15); break;
                    case "yorker": d.name = "Yorker"; d.length = R(1.7, 2.2); d.line = off * R(-0.08, 0.12); break;
                    case "bouncer": d.name = "Bouncer"; d.length = R(9, 10.5); d.speed = R(36, 40); d.line = off * R(0.05, 0.3); break;
                    case "slower": d.name = "Slower ball"; d.speed = R(27, 30); d.length = R(4, 6); break;
                    case "slowbounce": d.name = "Slower bouncer"; d.speed = R(28, 31); d.length = R(8.5, 10); d.line = off * R(0, 0.3); break;
                    case "legcut": d.name = "Leg cutter"; d.speed = R(32, 35); d.length = R(4.5, 6.5); d.line = off * R(0.02, 0.32); d.turn = off * R(0.9, 1.6); break;
                    case "offcut": d.name = "Off cutter"; d.speed = R(32, 35); d.length = R(4.5, 6.5); d.line = off * R(-0.08, 0.18); d.turn = -off * R(0.9, 1.6); break;
                    case "reverse": d.name = "Reverse swinger"; d.swing = -off * R(8.8, 10.5); d.length = R(2.2, 3.4); d.line = off * R(-0.08, 0.1); break;
                    case "across": d.name = "Angled across"; d.length = R(5, 7); d.line = off * R(0.15, 0.42); break;
                    case "heavy": d.name = "Heavy ball"; d.length = R(6.8, 8.2); d.line = off * R(-0.03, 0.26); d.lift = 1.14; d.swing = off * R(-1, 1); break;
                    case "wobble": d.name = "Wobble seam"; d.length = R(5, 6.8); d.line = off * R(-0.02, 0.26); d.turn = Either() * R(0.7, 1.5); break;
                    case "knuckle": d.name = "Knuckle ball"; d.speed = R(26, 29); d.length = R(3.5, 5.5); d.dip = 1.6; d.swing = Either() * R(1.6, 3.8); break;
                    case "wideyork": d.name = "Wide yorker"; d.length = R(1.8, 2.4); d.line = off * R(0.42, 0.62); break;
                }
                d.keep = 0.9;
            }
            else
            {
                d = new Delivery { name = "Off break", speed = R(22, 25), length = R(3.5, 5.5), line = off * R(-0.08, 0.22), swing = 0, turn = -off * R(1.9, 3.3), spin = true, keep = 0.82 };
                switch (type)
                {
                    case "legbreak": d.name = "Leg break"; d.turn = off * R(2.1, 3.7); d.line = off * R(0, 0.35); break;
                    case "googly": d.name = "Googly"; d.turn = -off * R(1.9, 3.2); break;
                    case "arm": d.name = "Arm ball"; d.turn = 0; d.speed = R(25, 27); break;
                    case "finger": d.name = "Finger spinner"; d.turn = off * R(1.8, 3); d.line = off * R(-0.03, 0.28); d.speed = R(22.5, 25); break;
                    case "under": d.name = "Undercutter"; d.turn = off * R(0.5, 1.1); d.line = off * R(-0.08, 0.12); d.speed = R(24.5, 26.5); d.lift = 0.8; d.keep = 0.92; break;
                    case "topspin": d.name = "Top spinner"; d.turn = 0; d.length = R(4.2, 6); d.dip = 2.2; d.lift = 1.2; break;
                    case "flipper": d.name = "Flipper"; d.turn = 0; d.speed = R(25.5, 27.5); d.length = R(4, 5.8); d.line = off * R(-0.06, 0.12); d.lift = 0.66; d.keep = 0.95; break;
                    case "doosra": d.name = "Doosra"; d.turn = off * R(1.8, 3); d.line = off * R(0, 0.28); break;
                    case "carrom": d.name = "Carrom ball"; d.turn = off * R(2.2, 3.6); d.line = off * R(0, 0.32); d.speed = R(21.5, 23.5); break;
                    case "wrist": d.name = "Wrist spinner"; d.turn = -off * R(2.1, 3.6); d.line = off * R(0.02, 0.32); break;
                    case "wrongun": d.name = "Wrong 'un"; d.turn = off * R(1.9, 3.2); d.line = off * R(-0.05, 0.25); break;
                    case "slider": d.name = "Slider"; d.turn = off * R(0.5, 1.1); d.line = off * R(-0.06, 0.12); d.speed = R(24.5, 26.5); d.keep = 0.93; d.lift = 0.88; break;
                    case "loop": d.name = "Looper"; d.turn = -off * R(2.1, 3.4); d.speed = R(20, 22); d.length = R(3.6, 5); d.dip = 2.6; d.lift = 1.12; break;
                    case "drifter": d.name = "Drifter"; d.turn = -off * R(2, 3.2); d.swing = off * R(3, 5); d.line = off * R(0, 0.25); break;
                    case "skid": d.name = "Skidder"; d.turn = 0; d.speed = R(25, 27); d.length = R(3.8, 5.4); d.line = off * R(-0.06, 0.14); d.lift = 0.8; d.keep = 0.95; break;
                }
            }
            d.left = s.left; d.speed *= s.speed; if (s.spin) d.turn *= s.turn;
            d.speed *= s.spin ? 1 + (level.pace - 1) * 0.62 : level.pace;
            d.speed = Math.Max(d.speed, 14.5); d.swing *= level.pace * level.bend;
            d.turn *= s.spin ? level.rip : 0.45 + 0.55 * level.pace;
            if (s.spin) d.line -= d.turn * 0.035;
            return d;
        }
    }

    // One innings of batting.
    public class Innings
    {
        public int maxBalls = 30, maxWickets = 10, runs, wickets, balls, batterRuns, batterBalls, fours, sixes;
        public bool Over => wickets >= maxWickets || balls >= maxBalls;
        public string Overs => (balls / 6) + "." + (balls % 6);
        public void Ball(int r, bool isOut)
        {
            balls++; batterBalls++; runs += r; batterRuns += r;
            if (r == 4) fours++;
            if (r == 6) sixes++;
            if (isOut) wickets++;
        }
        public void NextBatter() { batterRuns = batterBalls = 0; }
    }
}
