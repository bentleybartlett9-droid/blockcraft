// The browser game's grass, line for line (cricket/world.js). p is the spot on the ground in the browser's directions (z flipped).
Shader "Shed/Grass"
{
    Properties
    {
        _Blades ("Blades", 2D) = "white" {} _Mac ("Patches", 2D) = "gray" {} _Shade ("Shade", 2D) = "white" {} _Ads ("Boards", 2D) = "black" {}
    }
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
            sampler2D _Blades, _Mac, _Shade, _Ads;
            float4 _Light, _Mow; float _Day, _Night, _Dry, _Size, _Used, _Led, _Cz;
            struct appdata { float4 vertex : POSITION; UNITY_VERTEX_INPUT_INSTANCE_ID };
            struct v2f { float4 pos : SV_POSITION; float3 world : TEXCOORD0; UNITY_VERTEX_OUTPUT_STEREO };
            v2f vert(appdata v)
            {
                v2f o; UNITY_SETUP_INSTANCE_ID(v); UNITY_INITIALIZE_OUTPUT(v2f, o); UNITY_INITIALIZE_VERTEX_OUTPUT_STEREO(o);
                o.pos = UnityObjectToClipPos(v.vertex); o.world = mul(unity_ObjectToWorld, v.vertex).xyz; return o;
            }
            float4 frag(v2f i) : SV_Target
            {
                float2 g = float2(i.world.x, -i.world.z);
                float3 n1 = tex2D(_Blades, g * 0.72).rgb, n2 = tex2D(_Blades, float2(0.8 * g.x - 0.6 * g.y, 0.6 * g.x + 0.8 * g.y) * 0.33 + 0.31).rgb;
                float m1 = tex2D(_Mac, g * 0.021).r, m2 = tex2D(_Mac, g * 0.13 + 0.4).r, m3 = tex2D(_Mac, g * 0.55).r;
                float3 lum = float3(0.3, 0.6, 0.1);
                float3 turf = lerp(n1, n2, 0.4) * (0.66 + 0.34 * m1 + 0.28 * m2 + 0.24 * m3) * float3(1.22, 0.98, 0.86) * 1.24;
                turf = lerp(dot(turf, lum).xxx, turf, 0.74) * float3(1.06, 1.0, 0.92);
                // mowing stripes that lighten or darken with the way you look at them
                float2 vd = normalize(float2(_WorldSpaceCameraPos.x, -_WorldSpaceCameraPos.z) - g + 0.001);
                float2 w = (g + float2(0, 10)) * 0.698 + (m2 - 0.5) * 0.22 + (m3 - 0.5) * 0.12, aw = fwidth(w) + 0.05;
                float2 st = (smoothstep(-aw, aw, sin(w)) * 2 - 1) * _Mow.xy;
                turf *= 1 + st.x * (0.07 + 0.12 * vd.y) + st.y * (0.06 + 0.10 * vd.x);
                turf = lerp(turf, turf * float3(1.16, 1.05, 0.72), smoothstep(0.52, 0.75, m1) * 0.4);
                if (_Dry > 0)
                {
                    float pt = m1 * 0.55 + m2 * 0.45;
                    turf = lerp(turf, turf * float3(1.42, 1.06, 0.55), saturate(_Dry * (0.35 + 0.75 * smoothstep(0.42, 0.66, pt))));
                    turf = lerp(turf, float3(0.37, 0.255, 0.14) * (0.65 + 0.7 * m3), _Dry * 0.8 * smoothstep(0.54, 0.70, pt + (m3 - 0.5) * 0.16));
                }
                // the square: used strips, bare ends and worn run-ups
                float sq = _Used * smoothstep(12.5, 11.0, abs(g.x)) * smoothstep(13.2, 12.0, abs(g.y + 10.06));
                turf = lerp(turf, turf * float3(1.17, 1.1, 0.9), sq * 0.6);
                float strip = smoothstep(0.03, 0.0, abs(frac(g.x / 3.06 + 0.5) - 0.5) - 0.47); turf *= 1 - sq * (1 - strip) * 0.12;
                float id = floor(g.x / 3.06 + 0.5), hw = frac(sin(id * 12.7 + 3.1) * 437.5), al = abs(g.y + 10.06);
                float used = step(0.5, abs(id)) * step(abs(id), 3.5) * sq * (abs(id) < 1.5 ? 0.45 : 1.0) * step(0.38, hw) * smoothstep(0.0, 0.05, 0.5 - abs(frac(g.x / 3.06 + 0.5) - 0.5))
                    * smoothstep(11.6, 11.2, al) * (0.10 + 0.9 * smoothstep(10.9, 9.2, al) * smoothstep(5.4, 8.4, al)) * (0.2 + 1.3 * m3);
                turf = lerp(turf, float3(0.42, 0.32, 0.16) * (0.75 + 0.5 * m3), clamp(used * hw, 0.0, 0.75) * _Used);
                float ru = smoothstep(1.0, 0.25, abs(abs(g.x) - 0.75)) * smoothstep(11.4, 12.4, al) * smoothstep(25.0, 15.0, al) * (0.4 + m3);
                turf = lerp(turf, float3(0.36, 0.29, 0.14), clamp(ru * 0.3, 0.0, 0.4));
                float shade = tex2D(_Shade, (g - float2(0, _Cz)) / _Size + 0.5).r;
                turf *= lerp(float3(1, 1, 1), lerp(float3(0.36, 0.43, 0.52), float3(1.06, 1.03, 0.96), shade), _Day);
                // under lights: a touch brighter in the middle, with the glow of the boards by the rope
                if (_Night > 0)
                {
                    float2 q = g - float2(0, _Cz); float rr = length(q);
                    turf *= lerp(1.0, lerp(1.26, 1.0, smoothstep(8.0, 72.0, rr)), _Night);
                    turf = lerp(dot(turf, lum).xxx, turf, 1 - 0.06 * _Night);
                    float3 led = tex2Dlod(_Ads, float4(atan2(q.x, q.y) * -1.4324, 0.5, 0, 8)).rgb;
                    turf += led * led * _Night * _Led * smoothstep(60.0, 67.5, rr) * step(rr, 68.2);
                }
                turf = lerp(turf, dot(turf, lum).xxx, 0.10) * lerp(float3(0.92, 1.0, 1.12), float3(0.98, 1.0, 0.80), _Night);
                return float4(ShedTone(turf * _Light.rgb), 1);
            }
            ENDCG
        }
    }
}
