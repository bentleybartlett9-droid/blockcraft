// The browser game's grass hill, line for line (cricket/hill.js). The vertex colour is how much sky each spot sees.
Shader "Shed/Hill"
{
    Properties { _Blades ("Blades", 2D) = "white" {} _Mac ("Patches", 2D) = "gray" {} }
    SubShader
    {
        Tags { "RenderType" = "Opaque" }
        Cull Off
        Pass
        {
            CGPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #pragma target 3.0
            #include "UnityCG.cginc"
            #include "Shed.cginc"
            sampler2D _Blades, _Mac;
            struct appdata { float4 vertex : POSITION; float4 color : COLOR; UNITY_VERTEX_INPUT_INSTANCE_ID };
            struct v2f { float4 pos : SV_POSITION; float3 world : TEXCOORD0; float3 color : COLOR; UNITY_VERTEX_OUTPUT_STEREO };
            v2f vert(appdata v)
            {
                v2f o; UNITY_SETUP_INSTANCE_ID(v); UNITY_INITIALIZE_OUTPUT(v2f, o); UNITY_INITIALIZE_VERTEX_OUTPUT_STEREO(o);
                o.pos = UnityObjectToClipPos(v.vertex); o.world = mul(unity_ObjectToWorld, v.vertex).xyz; o.color = v.color.rgb; return o;
            }
            float4 frag(v2f i) : SV_Target
            {
                float2 g = float2(i.world.x, -i.world.z); float r = length(g), a = atan2(g.x, g.y), h = i.world.y;
                float3 n1 = tex2D(_Blades, g * 0.62).rgb, n2 = tex2D(_Blades, float2(0.8 * g.x - 0.6 * g.y, 0.6 * g.x + 0.8 * g.y) * 0.23 + 0.31).rgb;
                float m1 = tex2D(_Mac, g * 0.019 + 0.2).r, m2 = tex2D(_Mac, g * 0.11 + 0.4).r, m3 = tex2D(_Mac, g * 0.47).r;
                float m4 = tex2D(_Mac, float2(a * r * 0.31, r * 0.105)).r, m5 = tex2D(_Mac, float2(a * r * 0.085 + 0.3, r * 0.030)).r, m6 = tex2D(_Mac, g * 0.034 + 0.7).r;
                float3 t = lerp(n1, n2, 0.45) * (0.50 + 0.36 * m1 + 0.34 * m2 + 0.30 * m3) * float3(1.50, 1.26, 1.04);
                t = lerp(dot(t, float3(0.3, 0.6, 0.1)).xxx, t, 0.86);
                t *= (0.70 + 0.62 * smoothstep(0.30, 0.68, m4)) * (0.82 + 0.38 * smoothstep(0.34, 0.64, m5));
                t = lerp(t, t * float3(1.55, 1.16, 0.60), smoothstep(0.45, 0.66, m1 * 0.5 + m2 * 0.5) * 0.8);
                float path = smoothstep(0.55, 0.0, abs(frac(a * 4.7 + sin(r * 0.16) * 0.22 + m2 * 0.2) - 0.5) * r * 0.21 - 0.05), worn = max(path * 0.85, smoothstep(0.60, 0.74, m2 * 0.62 + m3 * 0.38));
                float top = smoothstep(1.7, 1.1, abs(r - 97.2 + (m2 - 0.5) * 2.0));
                t = lerp(t, float3(0.30, 0.225, 0.125) * (0.62 + 0.75 * m3), clamp(worn * 0.55 + top * 0.72, 0.0, 0.86) * smoothstep(71.2, 73.0, r) * step(r, 110.0));
                float fig = smoothstep(86.0, 98.0, r + (m6 - 0.5) * 30.0), fleck = smoothstep(0.54, 0.66, tex2D(_Mac, g * 0.31).r);
                t *= lerp(float3(1.10, 1.07, 0.96), lerp(float3(0.42, 0.50, 0.56), float3(1.02, 1.0, 0.9), fleck * 0.7 * smoothstep(108.0, 92.0, r)), fig);
                t *= smoothstep(-0.35, 0.5, h + (m3 - 0.5) * 0.4 + 0.25) * 0.96;
                return float4(ShedTone(t * i.color), 1);
            }
            ENDCG
        }
    }
}
