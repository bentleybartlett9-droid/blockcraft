// Rico, Rover and Gloria, Louis, and bag time. The models and the way they run come from the browser game.
// Rico time at 50, Rover and Rico at 100, all three at 150. Louis after three boundaries in a row. Bag time at 200.
// Bag time: Tarrant has lost his cricket bag. He runs about yelling for it until it turns up.
using System.Collections.Generic;
using UnityEngine;

public class Extras : MonoBehaviour
{
    class Runner
    {
        public Transform t; public float lag, rx, rz, speed, seconds; public float[] hand;
        public List<Mesh> meshes; public Vector3[][][] frames; public int frame;
    }
    class Loaded { public Art.BatFile file; public Vector3[][][] frames; }

    readonly Dictionary<string, Loaded> loaded = new Dictionary<string, Loaded>();
    readonly List<Runner> runners = new List<Runner>();
    TextMesh sign;
    AudioSource voice;
    System.Action<string> bark;
    Transform kitBag;
    float t, long_, next;
    bool bag, found;
    static readonly Vector3 LOST = new Vector3(-9.5f, 0, -4);
    public bool On => runners.Count > 0;

    public void Setup(System.Action<string> play)
    {
        bark = play;
        voice = gameObject.AddComponent<AudioSource>();
        sign = new GameObject("BigSign").AddComponent<TextMesh>();
        sign.font = Resources.GetBuiltinResource<Font>("LegacyRuntime.ttf");
        sign.GetComponent<MeshRenderer>().sharedMaterial = sign.font.material;
        sign.fontSize = 120; sign.characterSize = 0.2f; sign.anchor = TextAnchor.MiddleCenter; sign.alignment = TextAlignment.Center;
        sign.transform.position = new Vector3(0, 10, 28); sign.color = Color.yellow;

        kitBag = new GameObject("KitBag").transform;
        var blue = new Color(0.09f, 0.23f, 0.55f);
        var body = Art.Shape(PrimitiveType.Capsule, Vector3.zero, new Vector3(0.3f, 0.46f, 0.3f), blue, kitBag);
        body.localRotation = Quaternion.Euler(0, 0, 90);
        Art.Shape(PrimitiveType.Cube, new Vector3(-0.27f, 0, 0), new Vector3(0.05f, 0.31f, 0.31f), new Color(1, 0.79f, 0.24f), kitBag);
        Art.Shape(PrimitiveType.Cube, new Vector3(0.27f, 0, 0), new Vector3(0.05f, 0.31f, 0.31f), new Color(1, 0.79f, 0.24f), kitBag);
        Art.Shape(PrimitiveType.Cube, new Vector3(0, 0.17f, 0), new Vector3(0.34f, 0.03f, 0.05f), Color.black, kitBag);
        Art.Shape(PrimitiveType.Cube, new Vector3(-0.55f, 0.04f, 0), new Vector3(0.3f, 0.035f, 0.035f), new Color(0.71f, 0.13f, 0.18f), kitBag); // a bat handle poking out
        kitBag.gameObject.SetActive(false);
    }

    void Add(string who, float lag, float rx, float rz, float speed)
    {
        if (!loaded.TryGetValue(who, out var l))
        {
            var file = Art.LoadModel("people/" + who);
            loaded[who] = l = new Loaded { file = file, frames = Art.Frames(file) };
        }
        var o = new GameObject(who).transform;
        var r = new Runner { t = o, lag = lag, rx = rx, rz = rz, speed = speed, seconds = l.file.seconds, hand = l.file.hand, frames = l.frames, meshes = Art.Build(l.file, "people/", o) };
        o.position = Lap(r, 0);
        runners.Add(r);
    }

    public void Stop()
    {
        foreach (var r in runners) Destroy(r.t.gameObject);
        runners.Clear(); bag = false;
        if (voice != null) voice.Stop();
        if (sign != null) sign.text = "";
        if (kitBag != null) kitBag.gameObject.SetActive(false);
    }

    public void Dogs(int score)
    {
        Stop(); t = 0; long_ = 30; next = 1;
        Add("rico", 0, 14, 22, 8);
        if (score >= 100) Add("rover", 1.6f, 15, 23, 8);
        if (score >= 150) Add("gloria", 3.2f, 13, 21, 8);
        sign.text = score >= 150 ? "ROVER, RICO AND GLORIA TIME" : score >= 100 ? "ROVER AND RICO TIME" : "RICO TIME";
    }

    public void Louis()
    {
        Stop(); t = 0; long_ = 30; next = 1;
        Add("louis", 0, 11, 20, 5);
        sign.text = "LOUIS TIME";
    }

    public void BagTime()
    {
        Stop(); t = 0; long_ = 46; next = 5; bag = true; found = false;
        Add("tarrant", 0, 7, 16, 5.5f);
        sign.text = "IT'S BAG TIME!";
        voice.PlayOneShot(Resources.Load<AudioClip>("audio/bagtime"));
        kitBag.gameObject.SetActive(true);
        kitBag.position = LOST + new Vector3(0, 0.16f, 0); kitBag.rotation = Quaternion.Euler(0, 40, 0);
    }

    // Laps of the middle of the ground, never across the pitch between the batter and bowler.
    static Vector3 Lap(Runner r, float time)
    {
        float a = (time * r.speed - r.lag) / ((r.rx + r.rz) / 2);
        return new Vector3(Mathf.Sin(a) * r.rx, 0, 10 + Mathf.Cos(a) * r.rz);
    }

    static void Move(Runner r, Vector3 to)
    {
        var going = to - r.t.position;
        r.t.position = to;
        if (going.sqrMagnitude > 0.000001f) r.t.rotation = Quaternion.LookRotation(going * -1); // the models face backwards on Unity's axes
    }

    void Update()
    {
        if (!On) return;
        t += Time.deltaTime;
        if (t > long_) { Stop(); return; }
        foreach (var r in runners)
        {
            if (!bag || t < 30) Move(r, Vector3.MoveTowards(r.t.position, Lap(r, t), r.speed * 1.6f * Time.deltaTime));
            else
            {
                // Off to where it is. Round behind the batter if he is on the other side of the pitch.
                var aim = found ? new Vector3(-60, 0, 10) : r.t.position.x > -1 ? new Vector3(-2, 0, -5) : LOST;
                Move(r, Vector3.MoveTowards(r.t.position, aim, 8.4f * Time.deltaTime));
                if (!found && Vector3.Distance(r.t.position, LOST) < 0.5f) { found = true; sign.text = "GOT THE BAG!"; }
            }
            Animate(r);
            if (bag && found)
            {
                int k = r.frame * 3;
                kitBag.position = r.t.TransformPoint(new Vector3(r.hand[k], r.hand[k + 1] - 0.25f, r.hand[k + 2]));
                kitBag.rotation = r.t.rotation * Quaternion.Euler(0, 90, 0);
            }
        }
        if (t < next || (bag && found)) return;
        if (bag) { next += 5; voice.PlayOneShot(Resources.Load<AudioClip>("audio/bagwho")); sign.text = "WHO'S GOT THE BAG?!"; }
        else { next += Random.Range(0.4f, 2.5f); bark("bark"); }
    }

    void Animate(Runner r)
    {
        int count = r.frames[0].Length, f = (int)((t + r.lag * 0.1f) / r.seconds * count) % count;
        if (f == r.frame) return;
        r.frame = f;
        for (int p = 0; p < r.meshes.Count; p++) { r.meshes[p].vertices = r.frames[p][f]; r.meshes[p].RecalculateNormals(); r.meshes[p].RecalculateBounds(); }
    }
}
