# encoding: utf-8
# Export everything the render-interior skill needs from the model open in SketchUp.
#
# Run it inside SketchUp, through the `sketchup` MCP (eval_ruby tool) or pasted in the Ruby console:
#
#   load "C:/path/to/.claude/skills/render-interior/scripts/sketchup_export.rb"
#   RenderInteriorExport.start("C:/path/to/render/<project>")
#
# start() answers at once and does the work a moment later: the MCP gives up on a call after 15
# seconds, and a large model takes longer than that to export. Results go to <out>/sketchup.json,
# whose "status" is "running", then "done" or "error". Read that file to know when it has finished.
#
# Written into <out>:
#   model.glb        what is visible on screen now. Hidden tags and hidden objects are left out
#   sketchup.json    cameras (the screen view and every scene), the materials in use with their
#                    areas and Enscape settings, tags, light hints, facts about the model
#   ref/active.png   the SketchUp view as it is on screen, to check the framing against
#
# Options, as a hash after the folder:
#   glb: false       skip the model, refresh cameras and materials only (fast)
#   ref: false       skip the reference image
#   ref_width: 1600  width of the reference image in pixels
#
# Other calls:
#   RenderInteriorExport.run(out, opts)     the same work, done before answering. Fine with glb: false
#   RenderInteriorExport.status(out)        one line: running, done or error
#   RenderInteriorExport.show_scene("name") put a saved scene on screen (this one does change the view)
#
# start() and run() change nothing in the model.
require 'json'
require 'fileutils'

module RenderInteriorExport
  FORMAT = 1
  M_PER_IN = 0.0254
  M2_PER_SQIN = M_PER_IN * M_PER_IN
  LIGHT_WORDS = /(^|[^a-z])(luz|led|spot|pendente|arandela|plafon|lumin|lustre|abajur|lamp|light|trilho)/i
  ENSCAPE_NUMBERS = %w[Opacity Roughness Metallic Specular EmissiveStrength IndexOfRefraction BumpAmount].freeze
  ENSCAPE_TEXT = %w[Type DiffuseColor TintColor EmissiveColor IsSolidGlass].freeze

  def self.start(out_dir, opts = {})
    out_dir = File.expand_path(out_dir.to_s)
    FileUtils.mkdir_p(out_dir)
    id = Time.now.strftime("%Y%m%d-%H%M%S")
    write_json(out_dir, { "format" => FORMAT, "status" => "running", "export_id" => id })
    UI.start_timer(0.3, false) { run(out_dir, opts, id) }
    "started #{id}: read #{File.join(out_dir, 'sketchup.json')} until its status is done"
  end

  def self.run(out_dir, opts = {}, id = nil)
    out_dir = File.expand_path(out_dir.to_s)
    FileUtils.mkdir_p(out_dir)
    id ||= Time.now.strftime("%Y%m%d-%H%M%S")
    t0 = Time.now
    model = Sketchup.active_model
    data = { "format" => FORMAT, "status" => "running", "export_id" => id }
    data["model"] = model_facts(model)
    data["views"] = views(model)
    data["tags"] = model.layers.map { |l| { "name" => clean(l.name), "visible" => tag_visible?(l) } }

    acc = { mats: {}, lights: {} }
    walk(model.entities, Geom::Transformation.new, nil, nil, nil, nil, model.layers[0], acc)
    rows = acc[:mats].map { |mat, rec| material_row(mat, rec) }
    data["default_material"] = rows.find { |r| r["name"] == "<default>" }
    data["materials"] = rows.reject { |r| r["name"] == "<default>" }.sort_by { |r| -r["area_m2"] }
    data["light_hints"] = acc[:lights].values.sort_by { |l| -l["count"] }.first(60)

    if opt(opts, :glb, true)
      glb = File.join(out_dir, "model.glb")
      File.delete(glb) if File.exist?(glb)
      ok = model.export(glb, { show_summary: false })
      raise "SketchUp could not export #{glb}. glTF export needs a recent SketchUp Pro" unless ok && File.exist?(glb)
      data["glb"] = { "file" => "model.glb", "bytes" => File.size(glb) }
    end

    if opt(opts, :ref, true)
      FileUtils.mkdir_p(File.join(out_dir, "ref"))
      view = model.active_view
      w = [[opt(opts, :ref_width, 1600).to_i, 400].max, 4000].min
      h = (w * view.vpheight.to_f / view.vpwidth).round
      ref = File.join(out_dir, "ref", "active.png")
      data["ref"] = "ref/active.png" if view.write_image({ filename: ref, width: w, height: h, antialias: true })
    end

    data["status"] = "done"
    data["seconds"] = (Time.now - t0).round(1)
    write_json(out_dir, data)
    summary(data)
  rescue StandardError => e
    write_json(out_dir, { "format" => FORMAT, "status" => "error", "export_id" => id,
                          "error" => clean("#{e.class}: #{e.message}"), "where" => (e.backtrace || []).first(3) })
    "error: #{e.message}"
  end

  def self.status(out_dir)
    path = File.join(File.expand_path(out_dir.to_s), "sketchup.json")
    return "no export in #{out_dir}" unless File.exist?(path)
    d = JSON.parse(File.read(path, encoding: "UTF-8"))
    d["status"] == "done" ? summary(d) : "#{d['status']} #{d['export_id']} #{d['error']}"
  end

  def self.show_scene(name)
    pages = Sketchup.active_model.pages
    want = name.to_s.downcase
    page = pages.find { |p| p.name.downcase == want } || pages.find { |p| p.name.downcase.include?(want) }
    return "no scene matches #{name}. Scenes: #{pages.map(&:name).join(' | ')}" unless page
    pages.selected_page = page
    "showing scene #{page.name}: wait 3 seconds for the transition to end, then call start()"
  end

  # ------------------------------------------------------------------------- pieces

  def self.opt(opts, key, default)
    return opts[key] if opts.key?(key)
    return opts[key.to_s] if opts.key?(key.to_s)
    default
  end

  def self.clean(text)
    text.to_s.dup.force_encoding("UTF-8").scrub("?")
  end

  def self.write_json(out_dir, data)
    path = File.join(out_dir, "sketchup.json")
    tmp = path + ".tmp"
    File.open(tmp, "w:UTF-8") { |f| f.write(JSON.pretty_generate(data)) }
    File.delete(path) if File.exist?(path)
    File.rename(tmp, path)
  end

  def self.summary(d)
    active = d["views"].first
    cam = active["perspective"] ? "perspective, fov #{active['fov_v_deg']}" : "PARALLEL PROJECTION: not usable as a photo camera"
    glb = d["glb"] ? "model.glb #{(d['glb']['bytes'] / 1048576.0).round(1)} MB" : "no glb"
    "done #{d['export_id']} in #{d['seconds']}s: #{glb}, #{d['materials'].length} materials in use, " \
      "#{d['views'].length - 1} scenes, screen view is #{cam}"
  end

  def self.model_facts(model)
    si = model.shadow_info
    units = model.options["UnitsOptions"]
    {
      "title" => clean(model.title),
      "sketchup_version" => Sketchup.version,
      "length_unit" => %w[inches feet millimetres centimetres metres][units["LengthUnit"]] || units["LengthUnit"],
      "unsaved_changes" => model.modified?,
      # North is +Y (the green axis) turned clockwise by this angle. Only meaningful if someone set it.
      "north_angle_deg" => si["NorthAngle"].to_f.round(2),
      "georeferenced" => model.georeferenced?,
      "shadows_on" => si["DisplayShadows"],
      "shadow_time" => si["ShadowTime"].to_s,
      # A section cut is a display effect: the exported model is whole.
      "active_section_cut" => model.entities.grep(Sketchup::SectionPlane).any?(&:active?)
    }
  end

  def self.views(model)
    view = model.active_view
    vw = view.vpwidth
    vh = view.vpheight
    selected = model.pages.selected_page
    list = [camera_row(view.camera, vw, vh).merge("name" => "active", "scene" => selected ? clean(selected.name) : nil,
                                                   "res" => [vw, vh])]
    model.pages.each do |page|
      next unless page.use_camera? && page.camera
      list << camera_row(page.camera, vw, vh).merge("name" => clean(page.name))
    end
    list
  end

  # Positions are in inches, as SketchUp stores them and as render_lib.sketchup_camera expects.
  def self.camera_row(cam, vw, vh)
    aspect = cam.aspect_ratio.to_f
    aspect = vw.to_f / vh if aspect <= 0.0
    row = {
      "eye_in" => cam.eye.to_a.map { |v| v.to_f.round(3) },
      "target_in" => cam.target.to_a.map { |v| v.to_f.round(3) },
      "up" => cam.up.to_a.map { |v| v.to_f.round(4) },
      "perspective" => cam.perspective?,
      "aspect" => aspect.round(4)
    }
    if cam.perspective?
      fov = cam.fov.to_f
      fov_v = cam.fov_is_height? ? fov : 2.0 * Math.atan(Math.tan(fov * Math::PI / 360.0) / aspect) * 180.0 / Math::PI
      row["fov_v_deg"] = fov_v.round(3)
      row["fov_is_height"] = cam.fov_is_height?
    else
      row["ortho_height_m"] = (cam.height.to_f * M_PER_IN).round(4)
    end
    # Two-point perspective shifts the lens. render_lib has no equivalent yet: the framing will differ.
    row["two_point_perspective"] = true if cam.respond_to?(:is_2d?) && cam.is_2d?
    row
  end

  def self.tag_visible?(layer)
    return false unless layer.visible?
    folder = layer.respond_to?(:folder) ? layer.folder : nil
    while folder
      return false unless folder.visible?
      folder = folder.folder
    end
    true
  end

  # Follows what is drawn: hidden objects and hidden tags are skipped, and a face with the default
  # material takes the material of the group or component around it.
  def self.walk(entities, tr, inherited, tag, top, component, layer0, acc)
    entities.each do |e|
      next if e.hidden?
      layer = e.layer
      next if layer && !tag_visible?(layer)
      own_tag = layer && layer != layer0 ? layer.name : tag
      if e.is_a?(Sketchup::Face)
        rec = (acc[:mats][e.material || inherited || :default] ||= new_record)
        area = e.area(tr) * M2_PER_SQIN
        rec[:area] += area
        rec[:faces] += 1
        rec[:tags][own_tag || "(untagged)"] += area
        rec[:tops][top || "(loose geometry)"] += area
        rec[:components][component] += area if component
      elsif e.is_a?(Sketchup::Group) || e.is_a?(Sketchup::ComponentInstance)
        defn = e.definition
        is_group = e.is_a?(Sketchup::Group)
        label = e.name.to_s.empty? ? (is_group ? nil : defn.name) : e.name
        note_light(e, defn, tr, acc) unless is_group
        walk(defn.entities, tr * e.transformation, e.material || inherited, own_tag,
             top || label || "(unnamed group, tag #{own_tag || 'none'})", is_group ? component : defn.name, layer0, acc)
      end
    end
  end

  def self.new_record
    { area: 0.0, faces: 0, tags: Hash.new(0.0), tops: Hash.new(0.0), components: Hash.new(0.0) }
  end

  def self.note_light(inst, defn, tr, acc)
    dicts = (defn.attribute_dictionaries.to_a + inst.attribute_dictionaries.to_a).map(&:name)
    by_name = "#{defn.name} #{inst.name}" =~ LIGHT_WORDS
    by_dict = dicts.any? { |n| n =~ /light/i }
    return unless by_name || by_dict
    row = (acc[:lights][defn.name] ||= { "component" => clean(defn.name), "count" => 0, "positions_m" => [],
                                         "why" => by_dict ? "light data from a render plugin" : "name" })
    row["count"] += 1
    return if row["positions_m"].length >= 12
    c = inst.bounds.center.transform(tr)
    row["positions_m"] << c.to_a.map { |v| (v.to_f * M_PER_IN).round(3) }
  end

  def self.top_of(hash, n = 4)
    hash.sort_by { |_, a| -a }.first(n).map { |k, _| clean(k) }
  end

  def self.material_row(mat, rec)
    row = { "name" => "<default>" }
    if mat != :default
      c = mat.color
      row = { "name" => clean(mat.name), "display_name" => clean(mat.display_name),
              "color" => [c.red, c.green, c.blue], "alpha" => mat.alpha.to_f.round(3) }
      if (tex = mat.texture)
        row["texture"] = { "file" => clean(File.basename(tex.filename.to_s.tr("\\", "/"))),
                           "pixels" => [tex.image_width, tex.image_height],
                           # The real size of one repeat of the image.
                           "repeat_m" => [(tex.width.to_f * M_PER_IN).round(4), (tex.height.to_f * M_PER_IN).round(4)] }
      end
      ens = enscape(mat)
      row["enscape"] = ens if ens
      row["vray"] = true if mat.attribute_dictionary("VRayInfo")
    end
    row["area_m2"] = rec[:area].round(3)
    row["faces"] = rec[:faces]
    row["tags"] = top_of(rec[:tags])
    row["in"] = top_of(rec[:tops])
    row["components"] = top_of(rec[:components])
    row
  end

  # Enscape keeps a material's settings as XML in an attribute dictionary. This is the only place a
  # SketchUp 2024 model records a finish: roughness, metal, glass, glow.
  def self.enscape(mat)
    xml = mat.get_attribute("Enscape.Material", "MaterialData")
    return nil unless xml.is_a?(String) && !xml.empty?
    out = {}
    ENSCAPE_NUMBERS.each do |key|
      out[key] = Regexp.last_match(1).to_f.round(4) if xml =~ %r{<#{key}>([^<]+)</#{key}>}
    end
    ENSCAPE_TEXT.each do |key|
      out[key] = clean(Regexp.last_match(1)) if xml =~ %r{<#{key}>([^<]+)</#{key}>}
    end
    out.empty? ? nil : out
  end
end
