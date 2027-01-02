// Cricket physics, carried over line for line from cricket/physics.js so the ball behaves the same.
// No Unity in here. Units: metres, seconds. The browser game's axes: striker's stumps at z=0,
// bowler's stumps at z=-20.12, y up. (CricketNets.cs flips z on the way in and out of Unity.)
using System;
using System.Collections.Generic;

namespace Shed
{
    public struct V3
    {
        public double x, y, z;
        public V3(double x, double y, double z) { this.x = x; this.y = y; this.z = z; }
        public static V3 operator +(V3 a, V3 b) => new V3(a.x + b.x, a.y + b.y, a.z + b.z);
        public static V3 operator -(V3 a, V3 b) => new V3(a.x - b.x, a.y - b.y, a.z - b.z);
        public static V3 operator *(V3 a, double k) => new V3(a.x * k, a.y * k, a.z * k);
        public static double Dot(V3 a, V3 b) => a.x * b.x + a.y * b.y + a.z * b.z;
        public double Length => Math.Sqrt(Dot(this, this));
        public static V3 Lerp(V3 a, V3 b, double t) => a + (b - a) * t;
    }

    public struct Q4
    {
        public double x, y, z, w;
        public Q4(double x, double y, double z, double w) { this.x = x; this.y = y; this.z = z; this.w = w; }
        public Q4 Conjugate => new Q4(-x, -y, -z, w);
        public V3 Rotate(V3 p)
        {
            double tx = 2 * (y * p.z - z * p.y), ty = 2 * (z * p.x - x * p.z), tz = 2 * (x * p.y - y * p.x);
            return new V3(p.x + w * tx + y * tz - z * ty, p.y + w * ty + z * tx - x * tz, p.z + w * tz + x * ty - y * tx);
        }
        public static Q4 Nlerp(Q4 a, Q4 b, double t)
        {
            double s = a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w < 0 ? -1 : 1;
            double x = a.x + (s * b.x - a.x) * t, y = a.y + (s * b.y - a.y) * t, z = a.z + (s * b.z - a.z) * t, w = a.w + (s * b.w - a.w) * t;
            double l = Math.Sqrt(x * x + y * y + z * z + w * w);
            return new Q4(x / l, y / l, z / l, w / l);
        }
    }

    public class Level { public string name; public double pace, assist, power, aim, pad, guide, carry, help, rip, bend; }

    public class BatKind
    {
        public double w = 1, len = 1, power = 1, sweet = 1, weight = 1, boost = 0;
        public bool spot = false;
    }

    public class Delivery
    { public string name = "Good length"; public bool left;
        public double speed, length, line, swing, turn, keep = 0.9, lift = 1, dip = 0;
        public bool spin = false;
    }

    public class Ball
    {
        public V3 p, v;
        public double swing, turn, keep, lift, dip;
        public bool spun, bounced;
        public Ball(V3 p, V3 v, Delivery d)
        {
            this.p = p; this.v = v; swing = d.swing; turn = d.turn; keep = d.keep; spun = d.spin; lift = d.lift; dip = d.dip;
        }
    }

    public class Hit { public V3 p, v, spin; public double quality, batSpeed; public bool edge; }

    public class FlightPath { public List<V3> pts = new List<V3>(); public List<bool> air = new List<bool>(); public List<double> speed = new List<double>(); public string end = "rest"; public double carry; }

    public static class Physics
    {
        public const double PITCH = 20.12, CREASE = 1.22, BALL_R = 0.036, BALL_M = 0.156;
        public const double FIELD_CX = 0, FIELD_CZ = -10, FIELD_R = 65;
        public const double STUMP_H = 0.711, STUMP_HALF_W = 0.114, PATH_DT = 1.0 / 90;
        const double G = 9.81, DRAG = 0.0065, LIFT = 0.00057, TURF = 0.35, RISE = 0.75;

        // The bat: origin at the bottom hand, blade runs along -Y, hitting face is +Z.
        public const double BX = 0.054, YTOP = -0.13, YBOT = -0.69, ZFRONT = 0.02, ZBACK = -0.034, SWEET = -0.50;

        public static readonly Dictionary<string, Level> LEVELS = new Dictionary<string, Level>
        {
            { "rookie", new Level { name = "Rookie", rip = 0.4, bend = 0.6, aim = 0.75, pace = 0.46, assist = 2.1, power = 2.05, pad = 0.075, guide = 0.45, carry = 0.53, help = 1.18 } },
            { "club",   new Level { name = "Club", rip = 0.43, bend = 0.66, aim = 0.72, pace = 0.58, assist = 1.7, power = 1.95, pad = 0.055, guide = 0.35, carry = 0.51, help = 1.13 } },
            { "pro",    new Level { name = "Pro", rip = 0.44, bend = 0.68, aim = 0.68, pace = 0.78, assist = 1.3, power = 1.65, pad = 0.03, guide = 0.2, carry = 0.56, help = 1.07 } },
            { "legend", new Level { name = "Legend", rip = 0.68, bend = 0.88, aim = 0.45, pace = 1.0, assist = 1.0, power = 1.4, pad = 0.012, guide = 0.08, carry = 0.64, help = 1.05 } },
            { "insane", new Level { name = "Insane", rip = 0.78, bend = 0.95, aim = 0.32, pace = 1.16, assist = 0.9, power = 1.35, pad = 0.006, guide = 0.04, carry = 0.68, help = 1.03 } },
        };

        static double Clamp(double n, double a, double b) => Math.Min(b, Math.Max(a, n));
        static double Mix(double a, double b, double t) => a + (b - a) * t;
        static double Hyp(double a, double b) => Math.Sqrt(a * a + b * b);

        // ---------- the ball on its way to you ----------
        public static bool StepDelivery(Ball b, double dt)
        {
            double s = b.v.Length, k = DRAG * s;
            double late = b.bounced ? 0 : Clamp((b.p.z + 17) / 6.2, 0.12, 2), rip = b.bounced || !b.spun ? 0 : b.turn;
            b.v.x += (-k * b.v.x + late * b.swing - 0.4 * rip) * dt;
            b.v.y += (-G - k * b.v.y - (0.45 * Math.Abs(rip) + (b.bounced ? 0 : b.dip)) * late) * dt;
            b.v.z += -k * b.v.z * dt;
            b.p.x += b.v.x * dt; b.p.y += b.v.y * dt; b.p.z += b.v.z * dt;
            if (b.p.y < BALL_R && b.v.y < 0)
            {
                b.p.y = BALL_R;
                b.v.y *= -0.57 * (b.bounced ? 1 : b.lift);
                if (!b.bounced) { b.bounced = true; b.v.z *= b.keep; b.v.x += b.turn; }
                return true;
            }
            return false;
        }

        static void Fly(V3 p, V3 vel, Delivery d, double zEnd, out V3 at, out double atT, out double bounceZ)
        {
            var b = new Ball(p, vel, d);
            double t = 0, bz = 10; bool found = false;
            while (b.p.z < zEnd && t < 4) { if (StepDelivery(b, 1.0 / 400) && !found) { found = true; bz = b.p.z; } t += 1.0 / 400; }
            at = b.p; atT = t;
            while (!b.bounced && t < 5) { if (StepDelivery(b, 1.0 / 400) && !found) { found = true; bz = b.p.z; } t += 1.0 / 400; }
            bounceZ = bz;
        }

        // The release velocity that pitches the ball where the bowler wants it.
        public static V3 SolveDelivery(V3 release, Delivery d)
        {
            double zEnd = -CREASE - 0.2, vx = 0, vy = 0;
            Func<double, double, V3> mk = (x, y) => new V3(x, y, Math.Sqrt(Math.Max(25, d.speed * d.speed - x * x - y * y)));
            V3 at; double t, bz;
            for (int i = 0; i < 4; i++)
            {
                double lo = -14, hi = 9;
                for (int k = 0; k < 14; k++)
                {
                    vy = (lo + hi) / 2;
                    Fly(release, mk(vx, vy), d, zEnd, out at, out t, out bz);
                    if (bz < -d.length) lo = vy; else hi = vy;
                }
                Fly(release, mk(vx, vy), d, zEnd, out at, out t, out bz);
                vx += (d.line - at.x) / t;
            }
            return mk(vx, vy);
        }

        // ---------- bat on ball ----------
        // The ball moves p0 to p1 while the bat moves (handA,qa) to (handB,qb). batV/batW: its speed and spin at the hand.
        public static Hit BatContact(V3 p0, V3 p1, V3 ballV, V3 handA, Q4 qa, V3 handB, Q4 qb, V3 batV, V3 batW, double dt, Level L, BatKind kind)
        {
            double near = Math.Min((p0 - handB).Length, (p1 - handB).Length);
            double power = L.power * kind.power, yBot = YBOT - (kind.len - 1) * 0.575;
            double travel = (p1 - p0).Length + (batV.Length + batW.Length * 0.7) * dt;
            if (near > 1.25 + travel) return null;
            int n = (int)Clamp(Math.Ceiling(travel / 0.012), 2, 160);
            double hx = BX * L.assist * kind.w, grow = (L.assist - 1) * 0.05 + L.pad * 0.5, skin = BALL_R + L.pad;
            for (int i = 0; i <= n; i++)
            {
                double t = (double)i / n;
                Q4 q = Q4.Nlerp(qa, qb, t);
                V3 hand = V3.Lerp(handA, handB, t), w = V3.Lerp(p0, p1, t);
                V3 l = q.Conjugate.Rotate(w - hand);
                V3 c = new V3(Clamp(l.x, -hx, hx), Clamp(l.y, yBot - grow, YTOP + grow), Clamp(l.z, ZBACK, ZFRONT));
                V3 nl = l - c;
                double dist = nl.Length;
                if (dist > skin) continue;
                if (dist < 1e-5) nl = new V3(0, 0, q.Conjugate.Rotate(ballV).z > 0 ? -1 : 1);
                else nl = nl * (1 / dist);
                double past = Math.Max(Math.Max(Math.Abs(l.x) - hx, yBot - grow - l.y), l.y - YTOP - grow);
                bool edge = past > 0.02 + L.pad * 0.6;
                if (edge) { nl.x *= 2; nl = nl * (1 / nl.Length); }
                else
                {
                    double side = nl.z >= 0 ? 1 : -1;
                    nl = new V3(nl.x * 0.25, nl.y * 0.25, side); nl = nl * (1 / nl.Length);
                }
                V3 nw = q.Rotate(nl);
                V3 r = w - hand;
                V3 bv = new V3(batV.x + batW.y * r.z - batW.z * r.y, batV.y + batW.z * r.x - batW.x * r.z, batV.z + batW.x * r.y - batW.y * r.x);
                double push0 = power * Mix(L.help, 1, Clamp((bv.Length - 7) / 11, 0, 1)) * Clamp(bv.Length / 3, 0, 1) + (power > 1 ? 1 - Clamp(bv.Length / 3, 0, 1) : 0);
                bv = bv * push0;
                V3 rel = ballV - bv;
                double vn = V3.Dot(rel, nw);
                if (vn >= 0) continue;
                double offLen = Math.Abs(l.y - SWEET) / (0.3 * kind.sweet), offWid = Math.Abs(l.x) / hx / Math.Sqrt(kind.sweet);
                double quality = Clamp(1 - 0.5 * offLen * offLen - 0.35 * offWid * offWid, edge ? 0 : L.pad * 5, 1);
                double mass = 1.15 * Math.Pow(kind.weight, 0.6), off = l.x / L.assist / Math.Sqrt(kind.w * kind.sweet), low = (l.y - SWEET) / Math.Sqrt(kind.sweet);
                double give = 1 / mass + low * low / 0.18 + off * off / 0.0042, ratio = 1 / (1 + BALL_M * give), e = Mix(0.18, 0.62, quality) * (1 - 0.0022 * Math.Max(0, -vn - 25));
                double j = -(1 + e) * ratio * vn, grip = 0.12;
                if (!edge)
                {
                    double a = Clamp(BALL_M * j * off / 0.0022 * 0.0005, -0.22, 0.22) * (1 - L.aim), c1 = Math.Cos(a), s1 = Math.Sin(a), face = nl.z < 0 ? -1 : 1;
                    nw = q.Rotate(new V3(nl.x * c1 + nl.z * s1 * face, nl.y, nl.z * c1 - nl.x * s1 * face));
                }
                V3 o = ballV + nw * j - (rel - nw * vn) * grip;
                double swing = Hyp(bv.x, bv.z), flat = Hyp(o.x, o.z);
                if (!edge && swing > 6 && flat > 1 && o.x * bv.x + o.z * bv.z > 0)
                {
                    double x = Mix(o.x / flat, bv.x / swing, L.aim), z = Mix(o.z / flat, bv.z / swing, L.aim), k = Hyp(x, z); if (k == 0) k = 1;
                    o.x = x / k * flat; o.z = z / k * flat;
                    double floor = -flat * Mix(0.6, 0.06, Math.Min(1, L.guide * 2)); if (o.y < floor) o.y = floor;
                }
                if (!edge && swing > 4 && o.y > 0 && o.x * bv.x + o.z * bv.z > 0)
                {
                    double h = Hyp(o.x, o.z), s0 = o.Length, el = Math.Atan2(o.y, h), rise = Math.Max(0.03, Math.Atan2(bv.y, swing));
                    if (el > rise) { double e1 = Mix(el, rise, RISE), cc = Math.Cos(e1) * s0 / h; o.x *= cc; o.z *= cc; o.y = Math.Sin(e1) * s0; }
                }
                if (!edge && quality > 0.4 && flat > 8)
                {
                    double h = Hyp(o.x, o.z), s0 = o.Length, el = Math.Atan2(o.y, h), to = el > 0.75 ? 0.62 : el > 0.19 && el < 0.5 ? 0.5 : el, e1 = Mix(el, to, Math.Min(1, L.guide));
                    if (e1 != el) { double cc = Math.Cos(e1) * s0 / h; o.x *= cc; o.z *= cc; o.y = Math.Sin(e1) * s0; }
                }
                double sp = o.Length, fast = 20, most = Mix(24, 40, quality * quality) * Math.Sqrt(kind.power), want = Math.Min(most, sp < fast ? sp : fast + (sp - fast) * L.carry);
                if (kind.spot && !edge && quality > 0.985 && sp > 22 && flat > 8)
                {
                    double h = Hyp(o.x, o.z), el = 0.7;
                    o.x *= Math.Cos(el) * 66 / h; o.z *= Math.Cos(el) * 66 / h; o.y = Math.Sin(el) * 66;
                }
                else if (sp > want) o = o * (want / sp);
                if (kind.boost > 0 && !edge && quality > 0.975 && sp > 18) o = o * kind.boost;
                V3 rt = rel - nw * vn; double ks = 2.5 * grip / BALL_R;
                V3 spin = new V3(ks * (nw.y * rt.z - nw.z * rt.y), ks * (nw.z * rt.x - nw.x * rt.z), ks * (nw.x * rt.y - nw.y * rt.x));
                double sl = spin.Length; if (sl > 120) spin = spin * (120 / sl);
                double push = Math.Max(0, BALL_R - dist) + 0.002;
                return new Hit { p = new V3(w.x + nw.x * push, Math.Max(BALL_R, w.y + nw.y * push), w.z + nw.z * push), v = o, spin = spin, quality = quality, edge = edge, batSpeed = bv.Length / push0 };
            }
            return null;
        }

        // ---------- after the hit ----------
        static bool InStumps(V3 p) => Math.Abs(p.x) < STUMP_HALF_W + BALL_R && p.y < STUMP_H + BALL_R;
        public static bool HitsStumps(V3 a, V3 b)
        {
            if ((a.z > 0) == (b.z > 0) || a.z == b.z) return false;
            V3 at = V3.Lerp(a, b, a.z / (a.z - b.z)); at.z = 0;
            return InStumps(at);
        }
        public static double Radius(V3 p) => Hyp(p.x - FIELD_CX, p.z - FIELD_CZ);

        static void TurfBounce(ref V3 vel, ref V3 w)
        {
            double down = -vel.y, e = Clamp(0.56 - 0.012 * down, 0.3, 0.56), sx = vel.x + w.z * BALL_R, sz = vel.z - w.x * BALL_R, s = Hyp(sx, sz);
            if (s > 1e-6)
            {
                double j = -Math.Min(2.0 / 7 * s, TURF * (1 + e) * down) / s, jx = j * sx, jz = j * sz;
                vel.x += jx; vel.z += jz; w.x -= 2.5 / BALL_R * jz; w.z += 2.5 / BALL_R * jx;
            }
            vel.x *= 0.92; vel.z *= 0.92; vel.y = down * e;
        }

        // The whole flight of a struck ball, up to the rope, rest or 14 s.
        public static FlightPath SimulatePath(V3 p, V3 vel, bool safe, V3 spin)
        {
            V3 w = spin, bp = p, bv = vel;
            var path = new FlightPath(); path.pts.Add(p); path.air.Add(true); path.speed.Add(vel.Length);
            bool air = true, rolling = false; double carry = -1, t = 0, dt = PATH_DT / 3;
            while (t < 14)
            {
                V3 prev = bp;
                for (int i = 0; i < 3; i++)
                {
                    double k = DRAG * bv.Length;
                    if (rolling)
                    {
                        double h = Hyp(bv.x, bv.z), nh = Math.Max(0, h - (2.6 + 0.05 * h) * dt), f = h > 0 ? nh / h : 0;
                        bv.x *= f; bv.z *= f; bv.y = 0; bp.y = BALL_R;
                    }
                    else
                    {
                        double x = bv.x, y = bv.y, z = bv.z;
                        bv.x += (LIFT * (w.y * z - w.z * y) - k * x) * dt; bv.y += (LIFT * (w.z * x - w.x * z) - G - k * y) * dt; bv.z += (LIFT * (w.x * y - w.y * x) - k * z) * dt;
                    }
                    bp = bp + bv * dt;
                    if (!rolling && bp.y < BALL_R && bv.y < 0)
                    {
                        bp.y = BALL_R;
                        if (air) { air = false; carry = Hyp(bp.x - p.x, bp.z - p.z); }
                        TurfBounce(ref bv, ref w);
                        if (bv.y < 0.7) rolling = true;
                    }
                }
                t += PATH_DT;
                path.pts.Add(bp); path.air.Add(air); path.speed.Add(bv.Length);
                if (t < 1.5 && !safe && HitsStumps(prev, bp)) { path.end = "stumps"; break; }
                if (Radius(bp) >= FIELD_R) { path.end = air ? "six" : "four"; break; }
                if (rolling && bv.Length < 0.05) break;
            }
            if (carry < 0)
            {
                V3 q = bp, u = bv;
                while (q.y > 0) { double k = DRAG * u.Length; u.x -= k * u.x * 0.01; u.y -= (G + k * u.y) * 0.01; u.z -= k * u.z * 0.01; q = q + u * 0.01; }
                carry = Hyp(q.x - p.x, q.z - p.z);
            }
            path.carry = carry;
            return path;
        }
    }
}
