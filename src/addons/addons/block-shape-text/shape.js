export default async function ({ addon, console }) {
  var BlocklyInstance = await addon.tab.traps.getBlockly();

  (function (Blockly) {
    const BlockSvg = BlocklyInstance.BlockSvg;
    var vm = addon.tab.traps.vm;

    const { GRID_UNIT } = BlockSvg;

    function path2SegmentList(path) {
      const cmds = structuredClone(BlockSvg.CUSTOM_NOTCH_UTIL.supportedCommands);
      cmds.z = 0;
      const segment = /([astvzqmhlc])([^astvzqmhlc]*)/ig;
    	const data = [];
    	path.replace(segment, (_, command, args) => {
    		let type = command.toLowerCase();
    		const numbers = args.match(/-?[0-9]*\.?[0-9]+(?:e[-+]?\d+)?/ig);
    		args = numbers ? numbers.map(Number) : [];
		    if (type == "m" && args.length > 2) {
		    	data.push([command].concat(args.splice(0, 2)));
		    	type = "l";
		    	command = command == "m" ? "l" : "L";
		    }

        while (true) {
          if (args.length == cmds[type]) {
            args.unshift(command);
            return data.push(args);
          }
          if (args.length < cmds[type]) throw new Error("malformed path data");
          data.push([command].concat(args.splice(0, cmds[type])));
        }
      });
      return data;
    }

    function scalePathXY (path, scaleX, scaleY) {
      const segments = path2SegmentList(path);
      return segments.map((segment) => {
        const name = segment[0].toLowerCase();
        if (name === "v") {
          segment[1] *= scaleY;
          return segment;
        }
        if (name === "a") {
          segment[1] *= scaleX;
          segment[2] *= scaleY;
          segment[6] *= scaleX;
          segment[7] *= scaleY;
          return segment;
        }

        return segment.map((val, i) => {
          if (!i) return val;
          return val *= i % 2 ? scaleX : scaleY;
        });
      }).flat().join(" ");
    }

    // horizontal distance a relative path covers (custom notches are relative paths)
    function pathWidth(path) {
      const endX = { c: 5, s: 3, q: 3, l: 1, t: 1, m: 1, h: 1, a: 6 };
      return path2SegmentList(path).reduce((w, s) => w + (s[endX[s[0]]] || 0), 0);
    }

    // Section 434: picture fields (turn arrows, green flag, loop arrow, extension icons) no taller than a plain
    // block row, scaled with their proportions kept, so they never make a block taller than MIN_BLOCK_Y.
    // New fields only: updateAllBlocks rebuilds every block after a padding change.
    const FieldImage = BlocklyInstance.FieldImage;
    const ogImageInit = FieldImage.prototype.init;
    FieldImage.prototype.init = function () {
      if (!this.fieldGroup_) {
        if (this.pmOgH_ === undefined) {
          this.pmOgW_ = this.width_;
          this.pmOgH_ = this.height_;
        }
        const max = BlockSvg.MIN_BLOCK_Y;
        const k = this.pmOgH_ > max ? max / this.pmOgH_ : 1;
        this.width_ = this.pmOgW_ * k;
        this.height_ = this.pmOgH_ * k;
        this.size_.width = this.width_;
        this.size_.height = this.height_;
      }
      return ogImageInit.call(this);
    };

    function updateAllBlocks() {
      const workspace = Blockly.getMainWorkspace();
      if (workspace) {
        workspace.pmFitZoom(); // another padding: other zoom levels (pm-whole-pixels.js)
        if (vm.editingTarget) {
          vm.emitWorkspaceUpdate();
        }
        const flyout = workspace.getFlyout();
        if (flyout) {
          const flyoutWorkspace = flyout.getWorkspace();
          Blockly.Xml.clearWorkspaceAndLoadFromXml(Blockly.Xml.workspaceToDom(flyoutWorkspace), flyoutWorkspace);
          workspace.getToolbox().refreshSelection();
          workspace.toolboxRefreshEnabled_ = true;
        }
      }
    }

    function applyChanges() {
      const multiplier = addon.settings.get("paddingSize") / 100;

      BlockSvg.SEP_SPACE_Y = 2 * GRID_UNIT * multiplier;
      BlockSvg.MIN_BLOCK_X = 16 * GRID_UNIT * multiplier;
      BlockSvg.MIN_BLOCK_X_OUTPUT = 12 * GRID_UNIT * multiplier;
      BlockSvg.MIN_BLOCK_X_SHADOW_OUTPUT = 12 * GRID_UNIT * multiplier; // as wide as an empty slot (INPUT_SHAPE_*_WIDTH)
      // a shadow input's side padding per output shape (1 hexagon, 2 round, 3 square): just clear of the slanted or round ends
      BlockSvg.SHADOW_PADDING = {1: 2.5 * GRID_UNIT * multiplier, 2: 1.5 * GRID_UNIT * multiplier, 3: GRID_UNIT * multiplier};
      BlockSvg.MIN_BLOCK_Y = 10 * GRID_UNIT * multiplier;
      BlockSvg.EXTRA_STATEMENT_ROW_Y = 8 * GRID_UNIT * multiplier;
      BlockSvg.MIN_BLOCK_X_WITH_STATEMENT = 40 * GRID_UNIT * multiplier;
      BlockSvg.MIN_BLOCK_Y_SINGLE_FIELD_OUTPUT = 8 * GRID_UNIT * multiplier;
      BlockSvg.MIN_BLOCK_Y_REPORTER = 10 * GRID_UNIT * multiplier;
      BlockSvg.MIN_STATEMENT_INPUT_HEIGHT = 6 * GRID_UNIT * multiplier;
      BlockSvg.NOTCH_WIDTH = 8 * GRID_UNIT * multiplier;
      BlockSvg.NOTCH_HEIGHT = 2 * GRID_UNIT * multiplier;
      BlockSvg.ICON_SEPARATOR_HEIGHT = 10 * GRID_UNIT * multiplier;

      // Square corners with no corner commands
      const r = (BlockSvg.CORNER_RADIUS = 0);

      // Notches at the left edge (section 432): a block's text starts after its notch, so the notch never
      // covers it and blocks can be shorter. span = drawn width, depth = how far it reaches into the block.
      // "v": a narrow, deep V. "saw": right angle at the top right (vertical wall towards the text).
      // "cut": right angle at the top left: the top-left corner itself is cut off (the path starts at (0, depth))
      // and the bump continues the left edge down, so a stack's left edge is one straight line.
      const shape = addon.settings.get("notchShape");
      const oldWidth = 16 + 8 * multiplier + 24 * (multiplier - 0.5);
      const depth = ((4 + 4 * multiplier) * 4) / 3;
      const span = oldWidth * (shape === "v" ? 0.6 : 0.3);
      BlockSvg.NOTCH_START_PADDING = 0;
      BlockSvg.NOTCH_SPAN = span;
      BlockSvg.NOTCH_LEFT_DROP = shape === "cut" ? depth : 0;
      // NOTCH_PATH_INNER: the dent at the bottom of a C mouth (the same as a block's top notch), drawn from the wall.
      // NOTCH_PATH_MOUTH: the bump at the top of a C mouth (the same as a block's bottom notch);
      // NOTCH_MOUTH_DROP is how far below the mouth top it meets the wall.
      // Section 475: a bump is `under` deeper than the dent it fills. The next block is drawn over that part, so its
      // smoothed slants blend with the block above instead of letting the background through.
      const unit = BlockSvg.NOTCH_HEIGHT;
      const under = unit * (shape === "saw" ? 0.6 : 0.75);
      BlockSvg.CRISP_LEVEL = shape === "saw" ? 2 : 1; // zoom levels drawn without smoothing (pm-whole-pixels.js)
      if (shape === "cut") {
        const side = (under * span) / depth;
        BlockSvg.NOTCH_PATH_LEFT = `l ${span} ${-depth} `;
        BlockSvg.NOTCH_PATH_RIGHT = `h ${side} l ${-span - side} ${depth + under} `;
        BlockSvg.NOTCH_PATH_INNER = `v ${depth} ${BlockSvg.NOTCH_PATH_LEFT}`;
      } else if (shape === "saw") {
        const side = unit / 4;
        const rise = ((span + side) * depth) / span;
        BlockSvg.NOTCH_PATH_LEFT = `l ${span} ${depth} v ${-depth} `;
        BlockSvg.NOTCH_PATH_RIGHT = `h ${side} v ${under + rise} l ${-span - side} ${-rise} `;
        BlockSvg.NOTCH_PATH_INNER = BlockSvg.NOTCH_PATH_LEFT;
      } else {
        const side = (under * span) / 2 / depth;
        BlockSvg.NOTCH_PATH_LEFT = `l ${span / 2} ${depth} l ${span / 2} ${-depth} `;
        BlockSvg.NOTCH_PATH_RIGHT = `h ${side} l ${-span / 2 - side} ${depth + under} l ${-span / 2} ${-depth} `;
        BlockSvg.NOTCH_PATH_INNER = BlockSvg.NOTCH_PATH_LEFT;
      }
      BlockSvg.NOTCH_MOUTH_DROP = BlockSvg.NOTCH_LEFT_DROP + under;
      BlockSvg.NOTCH_PATH_MOUTH = BlockSvg.NOTCH_PATH_RIGHT;
      BlockSvg.STATEMENT_INPUT_EDGE_WIDTH = Math.max(1, Math.round((4 * GRID_UNIT) / unit)) * unit;

      /* Custom Notch API Support (switch/case): as wide as the narrow V (a curvy notch squeezed into a right-angle
         notch's width is hard to read), at the left edge; the bump first moves from NOTCH_SPAN to its own width */
      const customSpan = oldWidth * 0.6;
      const deep = unit * 1.25; // `under` for these steeper notches

      // Where an item (text, input, picture) next to a notch may start: the first x, from the notch's start, where
      // the notch is at most (its top gap - 1) deep, plus 1 (section 441). gap = space between the row's top and the
      // item's top. The cut corner and the V get shallower to the right, so short items start inside their width;
      // the sawtooth is deepest at its vertical side, so items start after it; custom notches: after their width.
      const clear = 1;
      // block text is 16 px: its letters (ascenders to baseline) are about 12 tall, centred on the row; labels report height 0
      BlockSvg.LABEL_INK_HEIGHT = 12;
      BlockSvg.notchClearX = (gap, custom) => {
        const a = Math.max(0, Math.min(depth, gap - clear)) / depth;
        const x = custom ? customSpan : shape === "cut" ? span * (1 - a) : shape === "saw" ? span : span * (1 - a / 2);
        return x + clear;
      };
      BlockSvg.CUSTOM_NOTCHES.forEach((notch) => {
        if (!notch.ogLeft) {
          notch.ogLeft = notch.left;
          notch.ogRight = notch.right;
        }
        const scaleX = customSpan / pathWidth(notch.ogLeft);
        notch.left = scalePathXY(notch.ogLeft, scaleX, 1);
        const right = scalePathXY(notch.ogRight, scaleX, 1);
        notch.right = `h ${customSpan - span + unit / 2} v ${deep} h ${-unit / 2} ${right} v ${-deep} `;
      });

      BlockSvg.INPUT_SHAPE_HEXAGONAL_WIDTH = 12 * GRID_UNIT * multiplier;
      BlockSvg.INPUT_SHAPE_HEXAGONAL =
        "M " +
        4 * GRID_UNIT * multiplier +
        ",0 " +
        " h " +
        4 * GRID_UNIT +
        " l " +
        4 * GRID_UNIT * multiplier +
        "," +
        4 * GRID_UNIT * multiplier +
        " l " +
        -4 * GRID_UNIT * multiplier +
        "," +
        4 * GRID_UNIT * multiplier +
        " h " +
        -4 * GRID_UNIT +
        " l " +
        -4 * GRID_UNIT * multiplier +
        "," +
        -4 * GRID_UNIT * multiplier +
        " l " +
        4 * GRID_UNIT * multiplier +
        "," +
        -4 * GRID_UNIT * multiplier +
        " z";
      BlockSvg.INPUT_SHAPE_ROUND_WIDTH = 12 * GRID_UNIT * multiplier;
      BlockSvg.INPUT_SHAPE_ROUND =
        "M " +
        4 * GRID_UNIT * multiplier +
        ",0" +
        " h " +
        4 * GRID_UNIT * multiplier +
        " a " +
        4 * GRID_UNIT * multiplier +
        " " +
        4 * GRID_UNIT * multiplier +
        " 0 0 1 0 " +
        8 * GRID_UNIT * multiplier +
        " h " +
        -4 * GRID_UNIT * multiplier +
        " a " +
        4 * GRID_UNIT * multiplier +
        " " +
        4 * GRID_UNIT * multiplier +
        " 0 0 1 0 -" +
        8 * GRID_UNIT * multiplier +
        " z";

      BlockSvg.INPUT_SHAPE_SQUARE_WIDTH = 12 * GRID_UNIT * multiplier;

      BlockSvg.INPUT_SHAPE_HEIGHT = 8 * GRID_UNIT * multiplier;
      BlockSvg.FIELD_HEIGHT = 8 * GRID_UNIT * multiplier; // NOTE: Determines string input heights
      BlockSvg.FIELD_WIDTH = 6 * GRID_UNIT * Math.min(multiplier, 1) + 10 * GRID_UNIT * Math.max(multiplier - 1, 0);
      BlockSvg.FIELD_DEFAULT_CORNER_RADIUS = 4 * GRID_UNIT * multiplier;
      BlockSvg.EDITABLE_FIELD_PADDING = 1.5 * GRID_UNIT * multiplier;
      BlockSvg.BOX_FIELD_PADDING = 0.5 * GRID_UNIT * multiplier;
      BlockSvg.DROPDOWN_ARROW_PADDING = 2 * GRID_UNIT * multiplier;
      BlockSvg.FIELD_WIDTH_MIN_EDIT = 8 * GRID_UNIT * multiplier;
      BlockSvg.INLINE_PADDING_Y = 0; // no space above and below a value input: an inserted reporter is as tall as a block row (section 436)
      BlockSvg.SHAPE_IN_SHAPE_PADDING[1][0] = 5 * GRID_UNIT * multiplier;
      BlockSvg.SHAPE_IN_SHAPE_PADDING[1][2] = 5 * GRID_UNIT * multiplier;
      BlockSvg.SHAPE_IN_SHAPE_PADDING[1][3] = 5 * GRID_UNIT * multiplier;

      const d = BlockSvg.DEFINE_HAT_CORNER_RADIUS;
      BlockSvg.TOP_LEFT_CORNER_START = "m 0," + r;
      BlockSvg.TOP_LEFT_CORNER = "";
      BlockSvg.TOP_RIGHT_CORNER = "";
      BlockSvg.BOTTOM_RIGHT_CORNER = "";
      BlockSvg.BOTTOM_LEFT_CORNER = "";
      BlockSvg.INNER_TOP_LEFT_CORNER = "";
      BlockSvg.INNER_BOTTOM_LEFT_CORNER = "";
      BlockSvg.TOP_RIGHT_CORNER_DEFINE_HAT = `h ${d} v ${d} v ${GRID_UNIT - r}`;

      // Empty text/mixed slot: a plain square
      BlockSvg.INPUT_SHAPE_SQUARE = squareSlotPath();

      // C mouth wall to its notch: the same as a block's left edge to its top notch
      BlockSvg.STATEMENT_INPUT_INNER_SPACE = BlockSvg.NOTCH_START_PADDING - r;

    }

    function squareSlotPath() {
      const w = BlockSvg.INPUT_SHAPE_SQUARE_WIDTH, h = BlockSvg.INPUT_SHAPE_HEIGHT;
      return `m 0,0 h ${w} v ${h} h ${-w} z`;
    }

    function applyAndUpdate() {
      applyChanges();
      updateAllBlocks();
    }

    addon.settings.addEventListener("change", applyAndUpdate);

    applyAndUpdate();
  })(window.Blockly);
}
