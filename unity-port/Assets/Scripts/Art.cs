// Grounds, bats, people and sounds, made from the files exported out of the browser game.
using System.Collections.Generic;
using System.Globalization;
using System.Text.RegularExpressions;
using UnityEngine;

public static class Art
{
    [System.Serializable] public class Part { public float[] v, uv, f; public int[] tri; public string color, tex; public bool repeat; }
    [System.Serializable] public class BatFile { public string name; public float w, len, power, sweet, weight, boost, seconds; public float[] hand; public bool spot; public Part[] parts; }

    public static Material Flat(Texture t) { var m = new Material(Shader.Find("Unlit/Texture")); m.mainTexture = t; return m; }

    public static GameObject Make(string name, Mesh mesh, Material material, Transform parent)
    {
        var o = new GameObject(name); o.transform.SetParent(parent, false);
        o.AddComponent<MeshFilter>().mesh = mesh; o.AddComponent<MeshRenderer>().sharedMaterial = material;
        return o;
    }

    public static Transform Shape(PrimitiveType type, Vector3 pos, Vector3 size, Color colour, Transform parent = null)
    {
        var o = GameObject.CreatePrimitive(type); Object.Destroy(o.GetComponent<Collider>());
        o.transform.SetParent(parent, false); o.transform.localPosition = pos; o.transform.localScale = size;
        o.GetComponent<Renderer>().material.color = colour;
        return o.transform;
    }

    // The stadium and sky all round, as one big picture on the inside of a ball.
    public static GameObject Surround(string ground)
    {
        const int W = 64, H = 32; const float R = 400;
        var v = new Vector3[(W + 1) * (H + 1)]; var uv = new Vector2[v.Length]; var tri = new List<int>();
        for (int y = 0; y <= H; y++)
            for (int x = 0; x <= W; x++)
            {
                float lon = (x / (float)W - 0.5f) * 2 * Mathf.PI, lat = (y / (float)H - 0.5f) * Mathf.PI; int i = y * (W + 1) + x;
                v[i] = new Vector3(Mathf.Sin(lon) * Mathf.Cos(lat), Mathf.Sin(lat), Mathf.Cos(lon) * Mathf.Cos(lat)) * R;
                uv[i] = new Vector2(x / (float)W, y / (float)H);
                if (x < W && y < H) tri.AddRange(new[] { i, i + W + 1, i + 1, i + 1, i + W + 1, i + W + 2 });
            }
        var mesh = new Mesh { vertices = v, uv = uv, triangles = tri.ToArray() };
        return Make("Surround", mesh, Flat(Resources.Load<Texture2D>("grounds/" + ground + "_sky")), null);
    }

    static Mesh Flat(float x0, float x1, float z0, float z1, float y)
    {
        return new Mesh
        {
            vertices = new[] { new Vector3(x0, y, z0), new Vector3(x0, y, z1), new Vector3(x1, y, z1), new Vector3(x1, y, z0) },
            uv = new[] { new Vector2(0, 0), new Vector2(0, 1), new Vector2(1, 1), new Vector2(1, 0) },
            triangles = new[] { 0, 1, 2, 0, 2, 3 }
        };
    }

    // Only the middle 40 m of the turf picture: past that the surround picture shows the grass, rope and boards.
    static Mesh Near()
    {
        var m = Flat(-40, 40, -30, 50, 0); var uv = m.vertices.Length == 4 ? new Vector2[4] : null;
        for (int i = 0; i < 4; i++) uv[i] = new Vector2((m.vertices[i].x + 66) / 132, (m.vertices[i].z + 56) / 132);
        m.uv = uv; return m;
    }

    public static GameObject Ground(string ground)
    {
        var o = new GameObject("Ground");
        Make("Turf", Near(), Flat(Resources.Load<Texture2D>("grounds/" + ground + "_turf")), o.transform);
        Make("Pitch", Flat(-4, 4, -4, 24, 0.004f), Flat(Resources.Load<Texture2D>("grounds/" + ground + "_pitch")), o.transform);
        return o;
    }

    public static string[] BatIds() => Resources.Load<TextAsset>("bats/list").text.Split(new[] { '\n' }, System.StringSplitOptions.RemoveEmptyEntries);
    public static BatFile LoadBat(string id) => JsonUtility.FromJson<BatFile>(Resources.Load<TextAsset>("bats/" + id).text);

    public static BatFile LoadModel(string path) => JsonUtility.FromJson<BatFile>(Resources.Load<TextAsset>(path).text);
    public static void BuildBat(BatFile file, Transform parent) => Build(file, "bats/", parent);

    public static List<Mesh> Build(BatFile file, string folder, Transform parent)
    {
        foreach (Transform old in parent) Object.Destroy(old.gameObject);
        var meshes = new List<Mesh>();
        foreach (var p in file.parts)
        {
            var v = new Vector3[p.v.Length / 3]; var uv = new Vector2[v.Length];
            for (int i = 0; i < v.Length; i++) { v[i] = new Vector3(p.v[i * 3], p.v[i * 3 + 1], p.v[i * 3 + 2]); uv[i] = new Vector2(p.uv[i * 2], p.uv[i * 2 + 1]); }
            var mesh = new Mesh(); mesh.indexFormat = UnityEngine.Rendering.IndexFormat.UInt32;
            mesh.vertices = v; mesh.uv = uv; mesh.triangles = p.tri; mesh.RecalculateNormals();
            var m = new Material(Shader.Find("Standard")); m.SetFloat("_Glossiness", 0.2f);
            if (ColorUtility.TryParseHtmlString(p.color, out var c)) m.color = c;
            if (!string.IsNullOrEmpty(p.tex)) { var t = Resources.Load<Texture2D>(folder + p.tex); if (t != null) { t.wrapMode = p.repeat ? TextureWrapMode.Repeat : TextureWrapMode.Clamp; m.mainTexture = t; } }
            Make("Part", mesh, m, parent);
            meshes.Add(mesh);
        }
        return meshes;
    }

    // The running motion: the same shape recorded at several moments, one after another.
    public static Vector3[][][] Frames(BatFile file)
    {
        var all = new Vector3[file.parts.Length][][];
        for (int p = 0; p < all.Length; p++)
        {
            var part = file.parts[p]; int n = part.v.Length / 3, count = part.f.Length / part.v.Length;
            all[p] = new Vector3[count][];
            for (int f = 0; f < count; f++)
            {
                var v = all[p][f] = new Vector3[n];
                for (int i = 0; i < n; i++) { int k = (f * n + i) * 3; v[i] = new Vector3(part.f[k], part.f[k + 1], part.f[k + 2]); }
            }
        }
        return all;
    }

    public static Transform Person(string name, Color shirt)
    {
        var o = new GameObject(name).transform;
        Shape(PrimitiveType.Capsule, new Vector3(-0.11f, 0.45f, 0), new Vector3(0.16f, 0.45f, 0.16f), new Color(0.92f, 0.92f, 0.9f), o);
        Shape(PrimitiveType.Capsule, new Vector3(0.11f, 0.45f, 0), new Vector3(0.16f, 0.45f, 0.16f), new Color(0.92f, 0.92f, 0.9f), o);
        Shape(PrimitiveType.Capsule, new Vector3(0, 1.15f, 0), new Vector3(0.42f, 0.34f, 0.28f), shirt, o);
        Shape(PrimitiveType.Sphere, new Vector3(0, 1.62f, 0), Vector3.one * 0.24f, new Color(0.8f, 0.6f, 0.46f), o);
        Shape(PrimitiveType.Sphere, new Vector3(0, 1.7f, 0), new Vector3(0.27f, 0.14f, 0.27f), shirt, o);
        return o;
    }

    // Cut the one recording of hits into separate clips.
    public static Dictionary<string, List<AudioClip>> Sounds()
    {
        var all = Resources.Load<AudioClip>("audio/hits"); var found = new Dictionary<string, List<AudioClip>>();
        var data = new float[all.samples * all.channels]; all.GetData(data, 0);
        foreach (Match kind in Regex.Matches(Resources.Load<TextAsset>("audio/hits").text, "\"(\\w+)\":\\s*\\[((?:\\s*\\[[^\\]]*\\],?)+)\\s*\\]"))
        {
            var list = found[kind.Groups[1].Value] = new List<AudioClip>();
            foreach (Match cut in Regex.Matches(kind.Groups[2].Value, "\\[\\s*([\\d.]+),\\s*([\\d.]+)"))
            {
                int from = (int)(float.Parse(cut.Groups[1].Value, CultureInfo.InvariantCulture) * all.frequency);
                int n = Mathf.Min((int)(float.Parse(cut.Groups[2].Value, CultureInfo.InvariantCulture) * all.frequency), all.samples - from);
                var piece = new float[n * all.channels]; System.Array.Copy(data, from * all.channels, piece, 0, piece.Length);
                var clip = AudioClip.Create(kind.Groups[1].Value, n, all.channels, all.frequency, false); clip.SetData(piece, 0); list.Add(clip);
            }
        }
        return found;
    }
}
