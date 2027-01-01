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
        public static readonly (string name, bool spin, double speed, double turn, string[] balls)[] STYLES =
        {
            ("Express pace", false, 1.2, 1, new[] { "good", "good", "heavy", "bouncer", "bouncer", "yorker", "yorker", "full" }),
            ("Fast", false, 1.1, 1, new[] { "good", "good", "full", "yorker", "bouncer", "bouncer", "out", "slowbounce" }),
            ("Swing", false, 0.97, 1, new[] { "out", "out", "in", "in", "full", "good", "yorker" }),
            ("Medium", false, 0.87, 1, new[] { "good", "full", "slower", "slower", "yorker", "slowbounce" }),
            ("Off spin", true, 1.0, 1, new[] { "offbreak", "offbreak", "offbreak", "offbreak", "topspin", "arm" }),
            ("Leg spin", true, 0.93, 1.15, new[] { "legbreak", "legbreak", "legbreak", "googly", "googly", "topspin", "flipper" }),
        };

        public static Delivery Choose(int style, Level level, Random rng)
        {
            var s = STYLES[style]; double off = 1; // +1: a right-handed batter
            double R(double a, double b) => a + rng.NextDouble() * (b - a);
            string type = s.balls[rng.Next(s.balls.Length)];
            Delivery d;
            if (!s.spin)
            {
                if (type == "slowbounce" && level.pace < 0.7) type = "slower";
                d = new Delivery { speed = R(35, 39), length = R(5.5, 7.5), line = off * R(-0.05, 0.3), swing = off * R(-2.2, 2.8), turn = R(-0.4, 0.4) };
                if (type == "full") d.length = R(3, 4.5);
                if (type == "out") { d.swing = off * R(6.8, 8.6); d.length = R(4, 6); d.line = off * R(0.05, 0.4); }
                if (type == "in") { d.swing = -off * R(6.8, 8.6); d.length = R(4, 6); d.line = off * R(-0.08, 0.15); }
                if (type == "yorker") { d.length = R(1.7, 2.2); d.line = off * R(-0.08, 0.12); }
                if (type == "bouncer") { d.length = R(9, 10.5); d.speed = R(36, 40); d.line = off * R(0.05, 0.3); }
                if (type == "slower") { d.speed = R(27, 30); d.length = R(4, 6); }
                if (type == "slowbounce") { d.speed = R(28, 31); d.length = R(8.5, 10); d.line = off * R(0, 0.3); }
                if (type == "heavy") { d.length = R(6.8, 8.2); d.line = off * R(-0.03, 0.26); d.lift = 1.14; d.swing = off * R(-1, 1); }
                d.keep = 0.9;
            }
            else
            {
                d = new Delivery { speed = R(22, 25), length = R(3.5, 5.5), line = off * R(-0.08, 0.22), swing = 0, turn = -off * R(1.9, 3.3), spin = true, keep = 0.82 };
                if (type == "legbreak") { d.turn = off * R(2.1, 3.7); d.line = off * R(0, 0.35); }
                if (type == "googly") d.turn = -off * R(1.9, 3.2);
                if (type == "arm") { d.turn = 0; d.speed = R(25, 27); }
                if (type == "topspin") { d.turn = 0; d.length = R(4.2, 6); d.dip = 2.2; d.lift = 1.2; }
                if (type == "flipper") { d.turn = 0; d.speed = R(25.5, 27.5); d.length = R(4, 5.8); d.line = off * R(-0.06, 0.12); d.lift = 0.66; d.keep = 0.95; }
            }
            d.speed *= s.speed; if (s.spin) d.turn *= s.turn;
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
