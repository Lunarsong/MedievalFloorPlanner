"""Rebuild the Medieval Floor Planner mesh cache with Blender."""
import bpy, sys, json
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
from plan_parts import parts
from materials import build_mesh

OUT=Path(__file__).resolve().parents[1]/'models'
OUT.mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
meshes={name:build_mesh(name,part) for name,part in parts.items()}
neutral={}
for name,me in meshes.items():
    uv=me.uv_layers.active.data
    col=me.color_attributes['Pigment'].data
    def srgb(i):return ''.join('%02x'%round(v*255) for v in col[i].color_srgb[:3])
    def vec(v):return [round(c,7) for c in v]
    tris=me.loop_triangles
    neutral[name]=dict(verts=[vec(v.co) for v in me.vertices],
      faces=[list(f.vertices) for f in tris],uvs=[[vec(uv[i].uv) for i in f.loops] for f in tris],
      tints=[srgb(f.loops[0]) for f in tris],materials=[me.materials[f.material_index].name for f in tris])
(OUT/'local-meshes.json').write_text(json.dumps(neutral,separators=(',',':'))+'\n')
