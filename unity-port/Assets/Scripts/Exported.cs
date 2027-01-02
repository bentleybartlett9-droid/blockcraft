using UnityEngine;

// A ground exported from the browser game by tools/unity-export.mjs.
public static class Exported
{
    [System.Serializable] public class Piece { public string tex, kind; public int cut, tone; public bool repeat; public float[] v, uv, col; public int[] tri; }
    [System.Serializable] public class Grass { public float[] v, light, mow; public int[] tri; public float day, night, dry, size, used, led, cz; }
    [System.Serializable] public class GroundFile { public float exposure; public float[] sky; public Grass grass; public Piece[] parts; }

    public static bool Has(string ground) => Resources.Load<TextAsset>("world/" + ground + "/ground") != null;

    public static GameObject Build(string ground)
    {
        string folder = "world/" + ground + "/";
        var file = JsonUtility.FromJson<GroundFile>(Resources.Load<TextAsset>(folder + "ground").text);
        var root = new GameObject("Ground");
        Shader.SetGlobalFloat("_Exposure", file.exposure);
        var scenery = Shader.Find("Shed/Scenery");
        foreach (var p in file.parts)
        {
            var colors = new Color[p.col.Length / 3]; var uv = new Vector2[colors.Length];
            for (int i = 0; i < colors.Length; i++) { colors[i] = new Color(p.col[i * 3], p.col[i * 3 + 1], p.col[i * 3 + 2]); uv[i] = new Vector2(p.uv[i * 2], p.uv[i * 2 + 1]); }
            var mesh = Shape(p.v, p.tri); mesh.uv = uv; mesh.colors = colors;
            if (p.kind == "hill") // painted live, like the grass
            {
                var turf = new Material(Shader.Find("Shed/Hill")); turf.SetTexture("_Blades", Picture(folder + "blades", true)); turf.SetTexture("_Mac", Data(folder + "macro", Texture2D.grayTexture, true));
                Art.Make("Hill", mesh, turf, root.transform); continue;
            }
            var m = new Material(scenery); m.SetFloat("_Tone", p.tone); m.SetFloat("_Cut", p.cut);
            if (!string.IsNullOrEmpty(p.tex)) m.mainTexture = Picture(folder + p.tex, p.repeat);
            Art.Make("Part", mesh, m, root.transform);
        }
        var g = file.grass;
        if (g != null && g.tri != null && g.tri.Length > 0)
        {
            var m = new Material(Shader.Find("Shed/Grass"));
            m.SetTexture("_Blades", Picture(folder + "blades", true));
            m.SetTexture("_Mac", Data(folder + "macro", Texture2D.grayTexture, true));
            m.SetTexture("_Shade", Data(folder + "shade", Texture2D.whiteTexture, false));
            var ads = Picture(folder + "ads", true); if (ads != null) m.SetTexture("_Ads", ads);
            m.SetVector("_Light", new Vector4(g.light[0], g.light[1], g.light[2], 1)); m.SetVector("_Mow", new Vector4(g.mow[0], g.mow[1], 0, 0));
            m.SetFloat("_Day", g.day); m.SetFloat("_Night", g.night); m.SetFloat("_Dry", g.dry); m.SetFloat("_Size", g.size);
            m.SetFloat("_Used", g.used); m.SetFloat("_Led", g.led); m.SetFloat("_Cz", g.cz);
            Art.Make("Grass", Shape(g.v, g.tri), m, root.transform);
        }
        var eye = Camera.main;
        if (eye != null) { eye.clearFlags = CameraClearFlags.SolidColor; eye.backgroundColor = new Color(file.sky[0], file.sky[1], file.sky[2]).gamma; }
        return root;
    }

    static Mesh Shape(float[] v, int[] tri)
    {
        var at = new Vector3[v.Length / 3];
        for (int i = 0; i < at.Length; i++) at[i] = new Vector3(v[i * 3], v[i * 3 + 1], v[i * 3 + 2]);
        var mesh = new Mesh(); mesh.indexFormat = UnityEngine.Rendering.IndexFormat.UInt32;
        mesh.vertices = at; mesh.triangles = tri; return mesh;
    }

    static Texture2D Picture(string path, bool repeat)
    {
        var t = Resources.Load<Texture2D>(path);
        if (t != null) { t.wrapMode = repeat ? TextureWrapMode.Repeat : TextureWrapMode.Clamp; t.anisoLevel = 8; }
        return t;
    }

    // Pictures that hold numbers rather than colours must not be colour-corrected, so they are read as raw bytes.
    static Texture2D Data(string path, Texture2D otherwise, bool repeat)
    {
        var bytes = Resources.Load<TextAsset>(path); if (bytes == null) return otherwise;
        var t = new Texture2D(2, 2, TextureFormat.RGBA32, true, true); t.LoadImage(bytes.bytes);
        t.wrapMode = repeat ? TextureWrapMode.Repeat : TextureWrapMode.Clamp; return t;
    }
}
