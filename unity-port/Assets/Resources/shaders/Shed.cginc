// The browser game's finishing curve, so colours land the same here.
float _Exposure;
float3 ShedTone(float3 c)
{
    c *= _Exposure * 0.86; c = (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14);
    float l = dot(c, float3(0.2126, 0.7152, 0.0722));
    c = lerp(float3(l, l, l), c, lerp(1.06, 0.80, smoothstep(0.32, 0.85, l)));
    c *= lerp(float3(0.965, 0.995, 1.05), float3(1.0, 1.0, 0.995), smoothstep(0.02, 0.55, l));
    return saturate(c);
}
