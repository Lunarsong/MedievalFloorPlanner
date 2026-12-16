"""Called by compile.cjs with a temporary, already checked assembly file."""
from pathlib import Path
import json,sys,bpy
from math import radians
from mathutils import Vector
sys.path.insert(0,str(Path(__file__).parent))
from plan_parts import parts
from materials import build_mesh,viewport_material
source,dest=map(Path,sys.argv[sys.argv.index('--')+1:])
doc=json.loads(source.read_text())
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
scene.name=doc['recipe']['name']
scene['recipe']=json.dumps(doc['recipe'])
layers={}; meshes={}
for i,(layer,part,x,y,z,angle) in enumerate(doc['plan']):
    if layer not in layers:
        c=bpy.data.collections.new(layer)
        scene.collection.children.link(c)
        root=bpy.data.objects.new(layer,None)
        c.objects.link(root);root['layer']=layer;root.empty_display_size=.05
        layers[layer]=(c,root)
    c,root=layers[layer]
    if part not in meshes:
        meshes[part]=build_mesh(part,doc['surfaces'][part] if part in doc['surfaces'] else parts[part])
    ob=bpy.data.objects.new(part,meshes[part])
    c.objects.link(ob);ob.parent=root;ob.location=(x,y,z);ob.rotation_euler.z=radians(angle)
    component=doc['components'][i]
    ob['component']=component['id']
    if 'hinge' in component:
        ob['hinge']=component['hinge']
    ob['part']=part.split('@')[0]
bpy.context.view_layer.update()
if dest.suffix.lower()=='.glb':
    status=bpy.ops.export_scene.gltf(filepath=str(dest),export_format='GLB',export_yup=True,
        export_tangents=True,export_animations=False,export_extras=True,export_vertex_color='ACTIVE',
        export_apply=False,export_loglevel=-1)
    assert 'FINISHED' in status
else:
    for m in {mat for mesh in meshes.values() for mat in mesh.materials}:viewport_material(m)
    recipe=bpy.data.texts.new('Recipe.json')
    recipe.write(json.dumps(doc['recipe'],indent=2))
    points=[ob.matrix_world@Vector(pt) for ob in scene.objects if ob.type=='MESH' for pt in ob.bound_box]
    a=Vector(min(p[i] for p in points) for i in range(3))
    b=Vector(max(p[i] for p in points) for i in range(3))
    scene.world=bpy.data.worlds.new('Sky')
    scene.world.color=(.54,.68,.79)
    sun=bpy.data.lights.new('Sun','SUN');sun.energy=5.2;sun.angle=radians(4);sun.color=(1,.84,.68)
    light=bpy.data.objects.new('Sun',sun)
    scene.collection.objects.link(light)
    light.rotation_euler=Vector((-5,6,-7)).to_track_quat('-Z','Y').to_euler()
    for area in bpy.context.screen.areas:
        if area.type=='VIEW_3D':
            sp=area.spaces.active;sp.overlay.show_overlays=False
            sp.shading.color_type='TEXTURE';sp.shading.show_cavity=True
            sp.region_3d.view_distance=(b-a).length*.94
            sp.region_3d.view_location=(a+b)/2
            sp.region_3d.view_rotation=Vector((-.69,1,-.66)).to_track_quat('-Z','Y')
            sp.region_3d.view_perspective='ORTHO'
    bpy.ops.wm.save_as_mainfile(filepath=str(dest),compress=True)
