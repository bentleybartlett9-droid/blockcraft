// A fielder, keeper or bowler: the browser game's models, playing movements recorded from it.
using System.Collections.Generic;
using UnityEngine;

public class Cricketer
{
    [System.Serializable] class Clip { public string name; public int from, count; public float seconds; }
    [System.Serializable] class Meta { public Clip[] clips; public float[] path; public Art.Part[] parts; }

    class Model
    {
        public Meta meta; public byte[] data; public int perShot;
        public Art.BatFile file = new Art.BatFile(); // the shape it is built from
        readonly Dictionary<int, Vector3[][]> shots = new Dictionary<int, Vector3[][]>();

        public Vector3[][] Shot(int i)
        {
            if (shots.TryGetValue(i, out var s)) return s;
            s = new Vector3[meta.parts.Length][];
            int at = i * perShot;
            for (int p = 0; p < s.Length; p++)
            {
                s[p] = new Vector3[meta.parts[p].v.Length / 3];
                for (int v = 0; v < s[p].Length; v++, at += 6)
                    s[p][v] = new Vector3(Read(at), Read(at + 2), Read(at + 4));
            }
            return shots[i] = s;
        }

        float Read(int at) => (short)(data[at] | data[at + 1] << 8) / 1000f; // millimetres
    }

    static readonly Dictionary<string, Model> models = new Dictionary<string, Model>();

    static Model Load(string name)
    {
        if (models.TryGetValue(name, out var m)) return m;
        m = new Model { meta = JsonUtility.FromJson<Meta>(Resources.Load<TextAsset>("players/" + name).text), data = Resources.Load<TextAsset>("players/" + name + "_frames").bytes };
        foreach (var p in m.meta.parts) m.perShot += p.v.Length * 2;
        m.file.parts = m.meta.parts;
        return models[name] = m;
    }

    public readonly Transform root;
    readonly Model model;
    readonly List<Mesh> meshes;
    readonly Vector3[][] now;
    Clip clip; float time, shown = -1;

    public Cricketer(string name)
    {
        model = Load(name);
        root = new GameObject(name).transform;
        meshes = Art.Build(model.file, "players/", root);
        now = new Vector3[meshes.Count][];
        for (int p = 0; p < now.Length; p++) now[p] = (Vector3[])model.Shot(0)[p].Clone();
        Play(model.meta.clips[0].name);
    }

    public void Play(string name)
    {
        foreach (var c in model.meta.clips)
        {
            if (c.name != name) continue;
            if (clip != c) { clip = c; time = 0; shown = -1; }
            if (c.count == 1) Show(c.from, c.from, 0);
            return;
        }
    }

    public void Tick(float dt)
    {
        if (clip == null || clip.count == 1 || clip.name == "bowl") return;
        time += dt;
        float at = time / clip.seconds * clip.count % clip.count;
        int a = (int)at;
        Show(clip.from + a, clip.from + (a + 1) % clip.count, at - a);
    }

    void Show(int a, int b, float mix)
    {
        float key = a + mix;
        if (Mathf.Abs(key - shown) < 0.01f) return;
        shown = key;
        var from = model.Shot(a); var to = model.Shot(b);
        for (int p = 0; p < meshes.Count; p++)
        {
            for (int v = 0; v < now[p].Length; v++) now[p][v] = Vector3.Lerp(from[p][v], to[p][v], mix);
            meshes[p].vertices = now[p]; meshes[p].RecalculateNormals(); meshes[p].RecalculateBounds();
        }
    }

    // The run-up and delivery. t: seconds from letting go, less than nothing before it.
    public void Bowl(float t, bool left)
    {
        Play("bowl");
        int count = clip.count;
        float at = Mathf.Clamp((t + clip.seconds) * 10, 0, count - 1); // recorded ten times a second
        int a = (int)at, b = Mathf.Min(a + 1, count - 1);
        float mix = at - a, side = left ? -1 : 1;
        Show(a, b, mix);
        var path = model.meta.path;
        root.position = new Vector3(side * Mathf.Lerp(path[a * 2], path[b * 2], mix), 0, Mathf.Lerp(path[a * 2 + 1], path[b * 2 + 1], mix));
        root.rotation = Quaternion.identity;
        root.localScale = new Vector3(side, 1, 1); // a left-armer is the same man in a mirror
    }

    public void Show(bool on) => root.gameObject.SetActive(on);
}
