// Fireworks and white fire, made of little bright squares.
using System.Collections.Generic;
using UnityEngine;

public class Effects : MonoBehaviour
{
    class Spark { public Transform t; public Vector3 v; public float life, full, fall, size; }
    readonly List<Spark> sparks = new List<Spark>();
    readonly Dictionary<Color, Material> paints = new Dictionary<Color, Material>();

    Material Paint(Color c)
    {
        if (!paints.TryGetValue(c, out var m))
        {
            var t = new Texture2D(1, 1); t.SetPixel(0, 0, c); t.Apply();
            paints[c] = m = Art.Flat(t);
        }
        return m;
    }

    public void Add(Vector3 at, Vector3 velocity, Color colour, float size, float life, float fall)
    {
        var o = GameObject.CreatePrimitive(PrimitiveType.Cube); Destroy(o.GetComponent<Collider>());
        o.transform.position = at; o.transform.localScale = Vector3.one * size; o.GetComponent<Renderer>().sharedMaterial = Paint(colour);
        sparks.Add(new Spark { t = o.transform, v = velocity, life = life, full = life, fall = fall, size = size });
    }

    public void Firework(Vector3 at, Color colour)
    {
        for (int i = 0; i < 70; i++) Add(at, Random.onUnitSphere * Random.Range(6f, 11f), colour, 0.35f, Random.Range(0.9f, 1.6f), 5);
    }

    void Update()
    {
        for (int i = sparks.Count - 1; i >= 0; i--)
        {
            var s = sparks[i];
            s.life -= Time.deltaTime;
            if (s.life <= 0) { Destroy(s.t.gameObject); sparks.RemoveAt(i); continue; }
            s.v += Vector3.down * (s.fall * Time.deltaTime);
            s.t.position += s.v * Time.deltaTime;
            s.t.localScale = Vector3.one * (s.size * s.life / s.full);
        }
    }
}
