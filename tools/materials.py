"""PBR material routing and grain-aligned projections in Blender's source coordinates."""
import bpy, bmesh
from mathutils import Vector
from pathlib import Path
from plan_parts import OAK,DARK,CUT,HONEY,LIME,IRON,GOLD,LIGHT,BLUE,ROCK,SLATE,PALE
from functools import lru_cache

ROOT=Path(__file__).resolve().parents[1]
WOOD={OAK:'e2ad7f',DARK:'b48363',CUT:'ffca90',HONEY:'ffda9b','905834':'feb87b','a86d45':'ffda9a','9a623f':'f4c389','885031':'ebb483','a46c42':'ffcb98'}
SCANS={'Patina':.85,'CutOak':.86,'SlateEdge':.83,'RoyalSlate':1.21,'Limestone':.91,'Freestone':1.08,'Quarry':1.05,'Boards':.68,'Chestnut':.56,'Limewash':.45,'Fieldstone':.88,'BlueTile':1.03,'ClayTile':1.03,'Oak':.76,'Plaster':.67,'Slates':1.24,'Rubble':1.24,'Stone':.75,'Setts':1.29,'Flags':.96,'Earth':.84}
def surface(c,name):
    if c in WOOD:return 'Oak',WOOD[c]
    if c==LIME:return 'Plaster','ffe4b8'
    if c==LIGHT:return 'Wick',LIGHT
    if c in (IRON,GOLD,'lead'):return 'Metal',('4c5c69' if c=='lead' else c)
    if c in ('rubble','slates','setts','flags'):
        return c.capitalize(),{'rubble':'e3dbc9','slates':'9eb8da','setts':'eee2d4','flags':'fff0dc'}[c]
    if c in PALE+ROCK+['baa184','b7a487']:
        return 'Stone',('fffff0' if c in PALE else 'e5dece' if c in ROCK else 'ffeace')
    if name=='Track':return 'Earth','fff3e1' if c=='aa8158' else 'c8ad96'
    return 'Pigment',c

def linear(h):
    rgb=[x/255 for x in bytes.fromhex(h)]
    return tuple((v/12.92 if v<.04045 else ((v+.055)/1.055)**2.4) for v in rgb)+(1,)

@lru_cache(None)
def material(key):
    mat=bpy.data.materials.new(key)
    mat.use_nodes=True
    mat.use_backface_culling=key!='Pigment'
    nt=mat.node_tree
    p=nt.nodes.get('Principled BSDF')
    p.inputs['Roughness'].default_value=.48 if key=='Metal' else .79
    if key=='Metal':p.inputs['Metallic'].default_value=.74
    if key in ('Ember','Fire','Flame','Amber','Honey','Aether'):
        rgb,power={'Aether':((.028,.57,1.,1),2.1),'Amber':((1,.21,.018,1),1.25),'Honey':((1,.48,.052,1),2.35),'Ember':((1,.043,.003,1),.88),'Fire':((1,.142,.006,1),2.35),'Flame':((1,.53,.038,1),4.1)}[key]
        p.inputs['Emission Color'].default_value=rgb
        p.inputs['Emission Strength'].default_value=power
    if key.endswith('Glass'):
        opacity,rgb,intensity={
            'JewelGlass':(.82,(.015,.019,.032,1),.26),
            'ClearGlass':(.18,(.03,.08,.12,1),.12),
            'HoneyGlass':(.28,(1,.37,.046,1),1.05),
            'AmberGlass':(.39,(1,.16,.012,1),.92)
        }[key]
        mat.surface_render_method='BLENDED'
        p.inputs['Alpha'].default_value=opacity
        p.inputs['Roughness'].default_value=.23
        p.inputs['Emission Color'].default_value=rgb
        p.inputs['Emission Strength'].default_value=intensity
    if key=='Wick':
        p.inputs['Emission Color'].default_value=(1,.31,.044,1)
        p.inputs['Emission Strength'].default_value=8
    if key in SCANS:
        def tex(channel,y):
            tex=nt.nodes.new('ShaderNodeTexImage')
            tex.location=(-900,y);tex.name=channel
            tex.image=bpy.data.images.load(str(ROOT/'textures'/(key+'-'+channel+'.jpg')),check_existing=True)
            if channel!='albedo':tex.image.colorspace_settings.name='Non-Color'
            tex.image.pack()
            return tex.outputs['Color']
        nt.links.new(tex('albedo',450),p.inputs['Base Color'])
        normal=nt.nodes.new('ShaderNodeNormalMap')
        normal.location=(-341,-323)
        normal.inputs['Strength'].default_value=SCANS[key]
        nt.links.new(tex('normal',-290),normal.inputs['Color'])
        nt.links.new(normal.outputs[0],p.inputs['Normal'])
        split=nt.nodes.new('ShaderNodeSeparateColor')
        split.location=(-351,5)
        nt.links.new(tex('orm',77),split.inputs[0])
        nt.links.new(split.outputs['Green'],p.inputs['Roughness'])
        nt.links.new(split.outputs['Blue'],p.inputs['Metallic'])
    return mat

def viewport_material(mat):
    nt=mat.node_tree
    p=nt.nodes.get('Principled BSDF')
    col=nt.nodes.new('ShaderNodeVertexColor')
    col.layer_name='Pigment'
    col.location=(-603,654)
    src=col.outputs[0]
    if mat.name in SCANS:
        mix=nt.nodes.new('ShaderNodeMixRGB')
        mix.location=(-318,450);mix.blend_type='MULTIPLY'
        mix.inputs[0].default_value=1
        nt.links.new(src,mix.inputs[1])
        nt.links.new(nt.nodes['albedo'].outputs[0],mix.inputs[2])
        src=mix.outputs[0]
    nt.links.new(src,p.inputs['Base Color'])

def build_mesh(name,part):
    swept='materials' in part
    me=bpy.data.meshes.new(name)
    me.from_pydata(part['verts'],[],part['faces'])
    assert not me.validate(),name
    color=me.color_attributes.new(name='Pigment',type='BYTE_COLOR',domain='CORNER')
    uv=me.uv_layers.new(name='TiledMetre')
    used={}
    for poly in me.polygons:
        j=poly.index
        key,tint=(part['materials'][j],part['tints'][j]) if swept else surface(part['colors'][j],name)
        if not swept and name=='PlankFloor' and poly.normal.z>.99 and abs(poly.center.z)<.00001:
            key,tint='Boards','fff6e2'
        if key not in used:
            used[key]=len(used)
            me.materials.append(material(key))
        poly.material_index=used[key]
        nn=poly.normal
        axis=max(range(3),key=lambda a:abs(nn[a]))
        sign=1 if nn[axis]>=0 else -1
        if key=='Oak' and not swept:
            grain=Vector(part['axes'][j] or (0,0,1)).normalized()
            if abs(grain.dot(nn))>.98:grain=Vector((0,1,0)) if abs(nn.y)<.7 else Vector((1,0,0))
            u=grain.cross(nn).normalized()
            v=nn.cross(u)
            offset=0 if abs(grain.z)<.001 else .137
        for k,i in enumerate(poly.loop_indices):
            co=me.vertices[me.loops[i].vertex_index].co
            rgb=linear(tint)
            if swept:coord=part['uvs'][j][k]
            elif key=='Boards':coord=(-co.y/2,co.x/2)
            elif key=='Oak':
                # Repeat exactly once along a two-metre bay. Never use a
                # vertex index for phase, even on bevels of the same beam.
                coord=(co.dot(u)/.75+offset,co.dot(v)/2+.43*offset)
                if j in part.get('wood_uv',{}):
                    coord=part['wood_uv'][j][k]
                if name=='PlankFloor' and abs(nn.z)>.99:
                    coord=(-sign*co.y/2,co.x/2)
            elif key=='Slates':
                coord=(co.x/2.45,co.y*.707107)
            else:
                size={'Plaster':1.6,'Stone':1.14,'Rubble':2,'Earth':2,'Setts':2,'Flags':2}.get(key,1)
                a,b=[(sign*co.y,co.z),(-sign*co.x,co.z),(sign*co.x,co.y)][axis]
                coord=(a/size,b/size)
            uv.data[i].uv=coord
            if name=='Track':
                # Paint a gradual wheel-wear mask into the path instead of overlay polygons.
                d=min(abs(co.x-.39),abs(co.x-1.61))
                rgb=linear('ffc888' if d<.13 else 'dae5b5')
            color.data[i].color=rgb
    if any(len(poly.vertices)>4 for poly in me.polygons):
        bm=bmesh.new()
        bm.from_mesh(me)
        bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>4])
        bm.to_mesh(me)
        bm.free()
    if part.get('smooth'):
        normals=part['smooth']
        for poly in me.polygons:
            poly.use_smooth=str(poly.vertices[0]) in normals
        me.normals_split_custom_set_from_vertices([normals.get(str(i),(0,0,0)) for i in range(len(me.vertices))])
    me.update()
    me.calc_loop_triangles()
    return me
