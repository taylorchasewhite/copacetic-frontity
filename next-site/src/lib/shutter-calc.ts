export type LouverType = "movable" | "fixed";
export type LouverSize = 1.25 | 2.5 | 3.5;
export type ControlArmType = "hidden" | "front";
export type JoineryType = "dowel" | "mortise-tenon";
export type FoldingLayout =
	| "single-left"
	| "single-right"
	| "center-pair"
	| "bifold-left"
	| "bifold-right"
	| "bifold-center";

export interface FoldingLayoutSpec {
	id: FoldingLayout;
	label: string;
	shortLabel: string;
	defaultPanelCount: number;
	hasCenterMeeting: boolean;
	description: string;
}

export const FOLDING_LAYOUTS: readonly FoldingLayoutSpec[] = [
	{
		id: "single-left",
		label: "Single (hinged left)",
		shortLabel: "Single L",
		defaultPanelCount: 1,
		hasCenterMeeting: false,
		description: "One panel hinged on the left jamb, swinging left.",
	},
	{
		id: "single-right",
		label: "Single (hinged right)",
		shortLabel: "Single R",
		defaultPanelCount: 1,
		hasCenterMeeting: false,
		description: "One panel hinged on the right jamb, swinging right.",
	},
	{
		id: "center-pair",
		label: "Center-meeting pair (L | R)",
		shortLabel: "Pair L | R",
		defaultPanelCount: 2,
		hasCenterMeeting: true,
		description: "Two panels hinged at outer jambs that meet in the center.",
	},
	{
		id: "bifold-left",
		label: "Bifold left (LL)",
		shortLabel: "Bifold L",
		defaultPanelCount: 2,
		hasCenterMeeting: false,
		description: "Two panels hinged together that accordion-fold to the left.",
	},
	{
		id: "bifold-right",
		label: "Bifold right (RR)",
		shortLabel: "Bifold R",
		defaultPanelCount: 2,
		hasCenterMeeting: false,
		description: "Two panels hinged together that accordion-fold to the right.",
	},
	{
		id: "bifold-center",
		label: "Split bifold (LL | RR)",
		shortLabel: "4-panel LL | RR",
		defaultPanelCount: 4,
		hasCenterMeeting: true,
		description:
			"Four panels in two bifold pairs that fold outward from a center meeting seam.",
	},
];

export interface ShutterInput {
	louverType: LouverType;
	louverSize: LouverSize;
	controlArm: ControlArmType;
	/** Overall shutter height in 1/16" increments (192 = 12", 1280 = 80"). */
	heightSixteenths: number;
	/** Overall shutter width in 1/16" increments (128 = 8", 384 = 24"). */
	widthSixteenths: number;
	/** Number of identical shutter panels (multiplies cut & hardware quantities). */
	panelCount?: number;
	/** Stile-to-rail joinery method. Defaults to "dowel". */
	joinery?: JoineryType;
	/** Tenon length per end in 1/16" increments (used when joinery is "mortise-tenon"). */
	tenonLengthSixteenths?: number;
	/** Multi-panel folding / hinge layout. Defaults to "single-left". */
	foldingLayout?: FoldingLayout;
	/** Add 3/8" opposing light-blocking rabbet overlap on center-meeting stiles. */
	centerMeetingRabbet?: boolean;
}

export interface CutListItem {
	id: string;
	part: string;
	qtyPerPanel: number;
	totalQty: number;
	thicknessSixteenths: number;
	widthSixteenths: number;
	lengthSixteenths: number;
	note: string;
}

export interface HardwareItem {
	sku: string;
	name: string;
	category: "hardware" | "jig" | "bit";
	qtyPerPanel: number | null;
	totalQty: number | null;
	packSize: number | null;
	packsNeeded: number | null;
	note: string;
	url: string;
}

export interface ShutterPlan {
	input: Required<ShutterInput>;
	effectiveControlArm: ControlArmType | null;
	louverCount: number;
	frameThicknessSixteenths: number;
	stileWidthSixteenths: number;
	stileLengthSixteenths: number;
	topRailWidthSixteenths: number;
	bottomRailWidthSixteenths: number;
	railLengthSixteenths: number;
	louverThicknessSixteenths: number;
	louverWidthSixteenths: number;
	louverLengthSixteenths: number;
	louverPitchSixteenths: number;
	topPinOffsetSixteenths: number | null;
	bottomPinOffsetSixteenths: number | null;
	controlArmLengthSixteenths: number | null;
	middleRailRecommended: boolean;
	/** Multi-panel folding, center-rabbet, and joinery summary. */
	assembly: {
		foldingLayout: FoldingLayout;
		hasCenterMeeting: boolean;
		centerMeetingRabbetApplied: boolean;
		centerStileWidthSixteenths: number;
		centerRabbetOverlapSixteenths: number;
		joinery: JoineryType;
		tenonLengthSixteenths: number;
		railShoulderLengthSixteenths: number;
		totalOpeningWidthSixteenths: number;
	};
	/** Diagnostic intermediates for the collapsible "How the math works" section. */
	math: {
		minRailAllowanceSixteenths: number;
		remainingForRailsSixteenths: number;
		bottomCapSixteenths: number | null;
		bottomCapped: boolean;
		movableTopBaseSixteenths: number;
		fixedTopOffsetApplied: boolean;
		fixedTopQuirkDropApplied: boolean;
	};
	jambClearance: {
		/** How far the open louver (+ hidden bar if used) extends behind the rear face of the 1-1/16" stile */
		rearProjectionSixteenths: number;
		/** Minimum inside-mount window jamb/frame depth from front of shutter to window glass or locks */
		minJambDepthSixteenths: number;
		/** Air clearance included behind the louver/bar (1/4") */
		glassClearanceSixteenths: number;
	};
	cutList: CutListItem[];
	hardware: HardwareItem[];
}

export const SHUTTER_LIMITS = {
	minHeightInches: 12,
	maxHeightInches: 80,
	minWidthInches: 8,
	maxWidthInches: 24,
	middleRailThresholdInches: 48,
	minHeightSixteenths: 12 * 16,
	maxHeightSixteenths: 80 * 16,
	minWidthSixteenths: 8 * 16,
	maxWidthSixteenths: 24 * 16,
} as const;

export const SHUTTER_GLOSSARY = {
	stile: {
		term: "Stile",
		definition:
			"The two full-height vertical side boards of the shutter frame. Louver pins or mortise slots go into their inside edges.",
	},
	rail: {
		term: "Top and bottom rails",
		definition:
			"The horizontal boards connecting the stiles at the top and bottom. Their widths absorb whatever height is left after fitting whole louvers.",
	},
	pitch: {
		term: "Louver pitch",
		definition:
			"Center-to-center vertical spacing between adjacent louvers (1\" for 1-1/4\" louvers, 2\" for 2-1/2\", 3\" for 3-1/2\"). Determines how many louvers fit.",
	},
	controlArm: {
		term: "Hidden vs. front control arm",
		definition:
			"A hidden control arm is a thin stainless bar pinned to the rear edges of the louvers out of sight. A front control arm is a centered wood tilt rod stapled to the front.",
	},
	pinClearance: {
		term: "Pin shoulder clearance",
		definition:
			"Movable louvers are cut 1/16\" shorter than the rails so a 1/32\" nylon pin shoulder sits on each end, letting louvers swivel without rubbing the stiles.",
	},
	tensionPin: {
		term: "Tension pins",
		definition:
			"Slightly tighter nylon pins (6 included per 50-pack of #46388). Using two or more per panel keeps tilted louvers from drooping under their own weight.",
	},
	middleRail: {
		term: "Middle rail (divider rail)",
		definition:
			"An extra horizontal rail recommended on panels over 48\" tall to keep the stiles rigid and let you tilt the upper and lower louver banks independently.",
	},
	rabbet: {
		term: "Closing rabbet (5/16\")",
		definition:
			"A 5/16\" stepped notch milled along the inner edge of the top and bottom rails so the first and last movable louvers seat flush when closed to block light.",
	},
	beadDetail: {
		term: "Shutter bead & chamfer",
		definition:
			"A subtle decorative bead routed along the inner stile edge where it meets the chamfered rail end (Rockler bit #43503). Optional, but hides slight seasonal wood movement.",
	},
	boardFoot: {
		term: "Board foot (bf)",
		definition:
			"Standard lumberyard volume unit equal to 144 cubic inches (1\" × 12\" × 12\"). Rough 5/4 stock counts as 1.25\" thick when priced in board feet.",
	},
	s4s: {
		term: "Rough vs. S4S (surfaced four sides)",
		definition:
			"Rough lumber is cheaper and requires a jointer and planer to mill flat. S4S lumber is already surfaced flat and straight by the woodshop, ready to cut and drill.",
	},
	mortiseTenon: {
		term: "Mortise & tenon vs. dowels",
		definition:
			"Rockler's default cut list assumes dowels or loose tenons where rails stop at the stile edge. For integral mortise-and-tenon joinery, each rail must be cut longer by twice the tenon length (one tenon per end), while louver lengths stay unchanged.",
	},
	centerRabbet: {
		term: "Center-meeting rabbet (astragal overlap)",
		definition:
			"When two shutters meet in the center of a window, a plain butt seam leaves a light gap. Adding 3/16\" to each of the two center-meeting stiles (3/8\" total overlap) and cutting opposing 3/8\" × 17/32\" rabbets lets them overlap light-tight.",
	},
	jambDepth: {
		term: "Minimum window jamb depth",
		definition:
			"The inside-mount depth needed from the front of the shutter frame to the window glass, sash, or lock so louvers can swing wide open (0°) without hitting anything. Includes the 1-1/16\" frame, rear louver swing, rear hidden bar if selected, and 1/4\" breathing clearance. If your window jamb is shallower, use an outside-mount L-frame or Z-frame.",
	},
} as const;

interface SizeSpec {
	pitch: number;
	stileWidth: number;
	louverWidth: number;
	louverThickness: number;
	minRails: number;
	movableTopBase: number;
	fixedTopBase: number;
	bottomCap: number | null;
}

const SIZE_SPECS: Record<LouverSize, SizeSpec> = {
	1.25: {
		pitch: 16, // 1"
		stileWidth: 24, // 1-1/2"
		louverWidth: 20, // 1-1/4"
		louverThickness: 4, // 1/4"
		minRails: 67, // 4-3/16"
		movableTopBase: 35, // 2-3/16"
		fixedTopBase: 32, // 2"
		bottomCap: null,
	},
	2.5: {
		pitch: 32, // 2"
		stileWidth: 32, // 2"
		louverWidth: 40, // 2-1/2"
		louverThickness: 6, // 3/8"
		minRails: 85, // 5-5/16"
		movableTopBase: 45, // 2-13/16"
		fixedTopBase: 40, // 2-1/2"
		bottomCap: 60, // 3-3/4"
	},
	3.5: {
		pitch: 48, // 3"
		stileWidth: 32, // 2"
		louverWidth: 56, // 3-1/2"
		louverThickness: 6, // 3/8"
		minRails: 101, // 6-5/16"
		movableTopBase: 53, // 3-5/16"
		fixedTopBase: 48, // 3"
		bottomCap: 72, // 4-1/2"
	},
};

const FRAME_THICKNESS_SIXTEENTHS = 17; // 1-1/16" (5/4 stock)

function gcd(a: number, b: number): number {
	if (!Number.isFinite(a) || !Number.isFinite(b)) return 1;
	let x = Math.abs(Math.round(a));
	let y = Math.abs(Math.round(b));
	while (y !== 0) {
		const t = y;
		y = x % y;
		x = t;
	}
	return x || 1;
}

/** Format an integer count of 1/16" units as a clean woodworking fraction, e.g. `36-1/16"`. */
export function formatSixteenths(sixteenths: number, withQuotes = true): string {
	const sign = sixteenths < 0 ? "-" : "";
	const abs = Math.abs(Math.round(sixteenths));
	const whole = Math.floor(abs / 16);
	const rem = abs % 16;
	const q = withQuotes ? '"' : "";

	if (rem === 0) {
		return `${sign}${whole}${q}`;
	}
	const d = gcd(rem, 16);
	const frac = `${rem / d}/${16 / d}`;
	if (whole === 0) {
		return `${sign}${frac}${q}`;
	}
	return `${sign}${whole}-${frac}${q}`;
}

export function clampSixteenths(value: number, min: number, max: number): number {
	return Math.max(min, Math.min(max, Math.round(value)));
}

function rocklerUrl(sku: string): string {
	return `https://www.rockler.com/search?q=${encodeURIComponent(sku)}`;
}

export function calculateShutter(rawInput: ShutterInput): ShutterPlan {
	const louverType: LouverType = rawInput.louverType;
	const louverSize: LouverSize = rawInput.louverSize;
	const panelCount = Math.max(1, Math.min(20, Math.round(rawInput.panelCount ?? 1)));
	const joinery: JoineryType = rawInput.joinery ?? "dowel";
	const rawTenon = Math.max(0, Math.min(24, Math.round(rawInput.tenonLengthSixteenths ?? 12)));
	const tenonLengthSixteenths = joinery === "mortise-tenon" ? rawTenon : 0;
	const foldingLayout: FoldingLayout = rawInput.foldingLayout ?? "single-left";
	const layoutSpec =
		FOLDING_LAYOUTS.find((l) => l.id === foldingLayout) ?? FOLDING_LAYOUTS[0];
	const hasCenterMeeting = layoutSpec.hasCenterMeeting && panelCount >= 2;
	const centerMeetingRabbetApplied =
		Boolean(rawInput.centerMeetingRabbet) && hasCenterMeeting;

	// 1-1/4" movable only supports Front control arm; fixed shutters have no control arm.
	const effectiveControlArm: ControlArmType | null =
		louverType === "fixed"
			? null
			: louverSize === 1.25
				? "front"
				: rawInput.controlArm;

	const heightSixteenths = clampSixteenths(
		rawInput.heightSixteenths,
		SHUTTER_LIMITS.minHeightSixteenths,
		SHUTTER_LIMITS.maxHeightSixteenths,
	);
	const widthSixteenths = clampSixteenths(
		rawInput.widthSixteenths,
		SHUTTER_LIMITS.minWidthSixteenths,
		SHUTTER_LIMITS.maxWidthSixteenths,
	);

	const spec = SIZE_SPECS[louverSize];
	const louverCount = Math.max(
		1,
		Math.floor((heightSixteenths - spec.minRails) / spec.pitch),
	);
	const rem = heightSixteenths - louverCount * spec.pitch;
	const railShoulderLength = widthSixteenths - 2 * spec.stileWidth;
	const railLength = railShoulderLength + 2 * tenonLengthSixteenths;
	// Center-meeting rabbet adds 3/16" (3/16") to each of the two center-meeting stiles (3/8" total overlap).
	const centerRabbetOverlapSixteenths = centerMeetingRabbetApplied ? 6 : 0;
	const centerStileWidthSixteenths =
		spec.stileWidth + (centerMeetingRabbetApplied ? 3 : 0);

	// Total window opening width per Rockler Measuring Guide:
	// 1/16" gap at each outer wall jamb (2 × 1/16"), 1/16" at each bifold hinge seam,
	// 1/8" gap at center if non-rabbeted, or 0" net gap when overlapping 3/8" rabbet is used.
	const bifoldHingeSeams =
		foldingLayout === "bifold-center"
			? 2
			: foldingLayout === "bifold-left" || foldingLayout === "bifold-right"
				? 1
				: 0;
	const outerJambGaps = 2; // 2 × 1/16"
	const centerGap = hasCenterMeeting ? (centerMeetingRabbetApplied ? 0 : 2) : 0;
	const totalOpeningWidthSixteenths =
		panelCount * widthSixteenths + outerJambGaps + bifoldHingeSeams + centerGap;

	let topRailWidth: number;
	let bottomRailWidth: number;
	let bottomCapped = false;
	let fixedTopOffsetApplied = false;
	let fixedTopQuirkDropApplied = false;

	if (louverSize === 1.25) {
		if (louverType === "movable") {
			topRailWidth = spec.movableTopBase; // 2-3/16"
			bottomRailWidth = rem - topRailWidth;
		} else {
			topRailWidth = spec.fixedTopBase; // 2"
			bottomRailWidth = rem - topRailWidth;
		}
	} else {
		const bCap = spec.bottomCap!;
		if (rem - spec.movableTopBase <= bCap) {
			const mTop = spec.movableTopBase;
			const mBot = rem - mTop;
			if (louverType === "movable") {
				topRailWidth = mTop;
				bottomRailWidth = mBot;
			} else {
				fixedTopOffsetApplied = true;
				topRailWidth = mTop - 5; // -5/16"
				bottomRailWidth = mBot + 5; // +5/16"
			}
		} else {
			bottomCapped = true;
			const mTop = rem - bCap;
			if (louverType === "movable") {
				topRailWidth = mTop;
				bottomRailWidth = bCap;
			} else {
				// Matches Rockler's exact fixed-louver output when bottom rail hits its cap.
				fixedTopOffsetApplied = true;
				fixedTopQuirkDropApplied = true;
				topRailWidth = mTop - 5;
				bottomRailWidth = bCap;
			}
		}
	}

	let louverLength: number;
	let louverNote: string;
	if (louverType === "movable") {
		louverLength = railShoulderLength - 1; // -1/16" for 1/32" nylon pin shoulder on each end
		louverNote = '1/16" shorter than opening between stiles (1/32" pin shoulder per end)';
	} else if (louverSize === 1.25) {
		louverLength = railShoulderLength + 10; // +5/8" for 5/16" routed mortise into each stile
		louverNote = '5/8" longer than opening between stiles (5/16" mortise into each stile)';
	} else {
		louverLength = railShoulderLength;
		louverNote = "Matches opening between stiles (held with two fixed pins per end)";
	}

	const topPinOffsetSixteenths =
		louverType === "movable" ? topRailWidth + spec.pitch / 2 : null;
	const bottomPinOffsetSixteenths =
		louverType === "movable" ? bottomRailWidth + spec.pitch / 2 : null;

	const controlArmLengthSixteenths =
		louverType === "movable" && effectiveControlArm === "hidden"
			? (louverCount - 1) * spec.pitch + 5 // +5/16"
			: null;

	const tenonNoteSuffix =
		tenonLengthSixteenths > 0
			? ` · includes ${formatSixteenths(tenonLengthSixteenths)} tenon each end (${formatSixteenths(railShoulderLength)} shoulder-to-shoulder)`
			: "";

	const cutList: CutListItem[] = [];

	if (centerMeetingRabbetApplied) {
		const standardStileTotal = 2 * panelCount - 2;
		if (standardStileTotal > 0) {
			cutList.push({
				id: "stiles-standard",
				part: "Standard stiles (hinged & outer)",
				qtyPerPanel: 2,
				totalQty: standardStileTotal,
				thicknessSixteenths: FRAME_THICKNESS_SIXTEENTHS,
				widthSixteenths: spec.stileWidth,
				lengthSixteenths: heightSixteenths,
				note: "5/4 stock; full shutter height",
			});
		}
		cutList.push({
			id: "stiles-center-rabbet",
			part: "Center-meeting stiles (rabbeted)",
			qtyPerPanel: 1,
			totalQty: 2,
			thicknessSixteenths: FRAME_THICKNESS_SIXTEENTHS,
			widthSixteenths: centerStileWidthSixteenths,
			lengthSixteenths: heightSixteenths,
			note: '+3/16" each for opposing 3/8" × 17/32" light-blocking rabbet',
		});
	} else {
		cutList.push({
			id: "stiles",
			part: "Stiles (left & right)",
			qtyPerPanel: 2,
			totalQty: 2 * panelCount,
			thicknessSixteenths: FRAME_THICKNESS_SIXTEENTHS,
			widthSixteenths: spec.stileWidth,
			lengthSixteenths: heightSixteenths,
			note: "5/4 stock; full shutter height",
		});
	}

	cutList.push(
		{
			id: "top-rail",
			part: "Top rail",
			qtyPerPanel: 1,
			totalQty: 1 * panelCount,
			thicknessSixteenths: FRAME_THICKNESS_SIXTEENTHS,
			widthSixteenths: topRailWidth,
			lengthSixteenths: railLength,
			note:
				(bottomCapped
					? "Widened after bottom rail reached its max cap"
					: "Standard top rail allowance") + tenonNoteSuffix,
		},
		{
			id: "bottom-rail",
			part: "Bottom rail",
			qtyPerPanel: 1,
			totalQty: 1 * panelCount,
			thicknessSixteenths: FRAME_THICKNESS_SIXTEENTHS,
			widthSixteenths: bottomRailWidth,
			lengthSixteenths: railLength,
			note:
				(bottomCapped && spec.bottomCap
					? `Capped at ${formatSixteenths(spec.bottomCap)}`
					: "Absorbs remaining vertical height") + tenonNoteSuffix,
		},
		{
			id: "louvers",
			part: `${formatSixteenths(spec.louverWidth)} ${louverType} louvers`,
			qtyPerPanel: louverCount,
			totalQty: louverCount * panelCount,
			thicknessSixteenths: spec.louverThickness,
			widthSixteenths: spec.louverWidth,
			lengthSixteenths: louverLength,
			note: louverNote,
		},
	);

	if (controlArmLengthSixteenths !== null) {
		cutList.push({
			id: "control-arm",
			part: "Hidden control arm (stainless bar)",
			qtyPerPanel: 1,
			totalQty: 1 * panelCount,
			thicknessSixteenths: 0,
			widthSixteenths: 0,
			lengthSixteenths: controlArmLengthSixteenths,
			note: `(N - 1) × ${formatSixteenths(spec.pitch)} + 5/16"`,
		});
	}

	const hardware: HardwareItem[] = [];

	if (louverType === "movable") {
		const pinSku = louverSize === 1.25 ? "49178" : "46388";
		const pinQtyPerPanel = louverCount * 2;
		const pinTotal = pinQtyPerPanel * panelCount;
		hardware.push({
			sku: pinSku,
			name:
				louverSize === 1.25
					? 'Rockler Shutter Pins for 1-1/4" Movable Louvers (50-pack)'
					: 'Rockler Nylon Shutter Pins for 2-1/2" & 3-1/2" Louvers (50-pack)',
			category: "hardware",
			qtyPerPanel: pinQtyPerPanel,
			totalQty: pinTotal,
			packSize: 50,
			packsNeeded: Math.ceil(pinTotal / 50),
			note:
				louverSize === 1.25
					? "2 pins per louver"
					: "2 pins per louver (includes 6 tension pins per pack)",
			url: rocklerUrl(pinSku),
		});

		if (effectiveControlArm === "hidden") {
			const nailQtyPerPanel = louverCount;
			const nailTotal = nailQtyPerPanel * panelCount;
			hardware.push({
				sku: "45400",
				name: "Rockler Stainless Steel Nails for Hidden Control Arm (50-pack)",
				category: "hardware",
				qtyPerPanel: nailQtyPerPanel,
				totalQty: nailTotal,
				packSize: 50,
				packsNeeded: Math.ceil(nailTotal / 50),
				note: "1 pin per louver rear edge",
				url: rocklerUrl("45400"),
			});

			const barSku = louverSize === 2.5 ? "49991" : "44880";
			const maxBarSixteenths = louverSize === 2.5 ? 54 * 16 + 10 : 54 * 16 + 5; // 54-5/8" or 54-5/16"
			const barsPerPanel = Math.max(
				1,
				Math.ceil((controlArmLengthSixteenths ?? 1) / maxBarSixteenths),
			);
			hardware.push({
				sku: barSku,
				name: `Rockler ${formatSixteenths(spec.louverWidth)} Hidden Control Arm`,
				category: "hardware",
				qtyPerPanel: barsPerPanel,
				totalQty: barsPerPanel * panelCount,
				packSize: 1,
				packsNeeded: barsPerPanel * panelCount,
				note: `Cut to ${formatSixteenths(controlArmLengthSixteenths ?? 0)}`,
				url: rocklerUrl(barSku),
			});
		} else {
			const stapleQtyPerPanel = louverCount * 2;
			const stapleTotal = stapleQtyPerPanel * panelCount;
			hardware.push({
				sku: "47678",
				name: "Rockler Front Control Arm Fasteners / Staples (50-pack)",
				category: "hardware",
				qtyPerPanel: stapleQtyPerPanel,
				totalQty: stapleTotal,
				packSize: 50,
				packsNeeded: Math.ceil(stapleTotal / 50),
				note: "2 per louver (1 in louver, 1 in wood tilt rod)",
				url: rocklerUrl("47678"),
			});
		}
	} else if (louverSize !== 1.25) {
		const fixedPinPerPanel = louverCount * 4;
		const fixedPinTotal = fixedPinPerPanel * panelCount;
		hardware.push({
			sku: "46943",
			name: 'Rockler Fixed Louver Pins for 2-1/2" & 3-1/2" Shutters (100-pack)',
			category: "hardware",
			qtyPerPanel: fixedPinPerPanel,
			totalQty: fixedPinTotal,
			packSize: 100,
			packsNeeded: Math.ceil(fixedPinTotal / 100),
			note: "4 pins per louver (2 per end to lock angle)",
			url: rocklerUrl("46943"),
		});
	}

	// Optional Rockler jigs & router bits for reference
	if (louverSize === 1.25 && louverType === "fixed") {
		hardware.push({
			sku: "49470",
			name: 'Rockler 1-1/4" Fixed Louver Routing Jig',
			category: "jig",
			qtyPerPanel: null,
			totalQty: null,
			packSize: null,
			packsNeeded: null,
			note: 'Routs 5/16" angled mortises in stiles (no louver pins needed)',
			url: rocklerUrl("49470"),
		});
	} else if (louverSize === 2.5) {
		hardware.push({
			sku: "44342",
			name: 'Rockler 2-1/2" Complete Shutter Jig Kit',
			category: "jig",
			qtyPerPanel: null,
			totalQty: null,
			packSize: null,
			packsNeeded: null,
			note: "Drilling templates for stiles, rails, and louvers",
			url: rocklerUrl("44342"),
		});
		hardware.push({
			sku: "43507",
			name: 'Rockler 2-1/2" Louver Router Bit',
			category: "bit",
			qtyPerPanel: null,
			totalQty: null,
			packSize: null,
			packsNeeded: null,
			note: "Shapes elliptical louver edges",
			url: rocklerUrl("43507"),
		});
	} else if (louverSize === 3.5) {
		hardware.push({
			sku: "47674",
			name: 'Rockler 3-1/2" Complete Shutter Jig Kit',
			category: "jig",
			qtyPerPanel: null,
			totalQty: null,
			packSize: null,
			packsNeeded: null,
			note: "Drilling templates for stiles, rails, and louvers",
			url: rocklerUrl("47674"),
		});
		hardware.push({
			sku: "43512",
			name: 'Rockler 3-1/2" Louver Router Bit',
			category: "bit",
			qtyPerPanel: null,
			totalQty: null,
			packSize: null,
			packsNeeded: null,
			note: "Shapes elliptical louver edges",
			url: rocklerUrl("43512"),
		});
	}

	if (louverType === "movable" && effectiveControlArm === "hidden") {
		hardware.push({
			sku: "45143",
			name: "Rockler Hidden Control Arm Jig Kit",
			category: "jig",
			qtyPerPanel: null,
			totalQty: null,
			packSize: null,
			packsNeeded: null,
			note: "Drills 1.2mm pilot holes on louver rear edges",
			url: rocklerUrl("45143"),
		});
	} else if (louverType === "movable" && effectiveControlArm === "front") {
		hardware.push({
			sku: "45352",
			name: "Rockler Front Control Arm Jig",
			category: "jig",
			qtyPerPanel: null,
			totalQty: null,
			packSize: null,
			packsNeeded: null,
			note: "Centers front control arm staples on each louver",
			url: rocklerUrl("45352"),
		});
	}

	hardware.push({
		sku: "43503",
		name: "Rockler Shutter Bead Router Bit (1/2\" Shank)",
		category: "bit",
		qtyPerPanel: null,
		totalQty: null,
		packSize: null,
		packsNeeded: null,
		note: "Optional bead & chamfer profile on stiles and rails",
		url: rocklerUrl("43503"),
	});

	// Minimum inside-mount window jamb/frame depth based on louver width, tilt, and rear control arm
	const halfFrameIn = FRAME_THICKNESS_SIXTEENTHS / 32; // 17/32"
	const halfLouverIn = spec.louverWidth / 32;
	const rearSwingFromCenterIn =
		louverType === "movable"
			? halfLouverIn
			: halfLouverIn * Math.cos((35 * Math.PI) / 180);
	const hiddenBarAllowanceIn = effectiveControlArm === "hidden" ? 0.25 : 0;
	const rearProjectionIn = Math.max(
		0,
		rearSwingFromCenterIn + hiddenBarAllowanceIn - halfFrameIn,
	);
	const glassClearanceSixteenths = 4; // 1/4" breathing clearance to glass/locks
	const rearProjectionSixteenths = Math.ceil(rearProjectionIn * 16);
	const minJambDepthSixteenths =
		FRAME_THICKNESS_SIXTEENTHS +
		rearProjectionSixteenths +
		glassClearanceSixteenths;

	return {
		input: {
			louverType,
			louverSize,
			controlArm: effectiveControlArm ?? "front",
			heightSixteenths,
			widthSixteenths,
			panelCount,
			joinery,
			tenonLengthSixteenths,
			foldingLayout,
			centerMeetingRabbet: centerMeetingRabbetApplied,
		},
		effectiveControlArm,
		louverCount,
		frameThicknessSixteenths: FRAME_THICKNESS_SIXTEENTHS,
		stileWidthSixteenths: spec.stileWidth,
		stileLengthSixteenths: heightSixteenths,
		topRailWidthSixteenths: topRailWidth,
		bottomRailWidthSixteenths: bottomRailWidth,
		railLengthSixteenths: railLength,
		louverThicknessSixteenths: spec.louverThickness,
		louverWidthSixteenths: spec.louverWidth,
		louverLengthSixteenths: louverLength,
		louverPitchSixteenths: spec.pitch,
		topPinOffsetSixteenths,
		bottomPinOffsetSixteenths,
		controlArmLengthSixteenths,
		middleRailRecommended:
			heightSixteenths > SHUTTER_LIMITS.middleRailThresholdInches * 16,
		assembly: {
			foldingLayout,
			hasCenterMeeting,
			centerMeetingRabbetApplied,
			centerStileWidthSixteenths,
			centerRabbetOverlapSixteenths,
			joinery,
			tenonLengthSixteenths,
			railShoulderLengthSixteenths: railShoulderLength,
			totalOpeningWidthSixteenths,
		},
		math: {
			minRailAllowanceSixteenths: spec.minRails,
			remainingForRailsSixteenths: rem,
			bottomCapSixteenths: spec.bottomCap,
			bottomCapped,
			movableTopBaseSixteenths: spec.movableTopBase,
			fixedTopOffsetApplied,
			fixedTopQuirkDropApplied,
		},
		jambClearance: {
			rearProjectionSixteenths,
			minJambDepthSixteenths,
			glassClearanceSixteenths,
		},
		cutList,
		hardware,
	};
}

export type WoodSpeciesId =
	| "basswood"
	| "poplar"
	| "soft-maple"
	| "cherry"
	| "white-oak"
	| "walnut";

export type MillingMode = "rough" | "s4s";

export interface WoodSpeciesInfo {
	id: WoodSpeciesId;
	name: string;
	finishGrade: "Paint-grade" | "Paint or stain" | "Stain / clear finish";
	summary: string;
	shopTip: string;
}

export const WOOD_SPECIES: readonly WoodSpeciesInfo[] = [
	{
		id: "basswood",
		name: "Basswood",
		finishGrade: "Paint-grade",
		summary:
			"Traditional shutter hardwood — very light, straight-grained, and dimensionally stable.",
		shopTip:
			"Drill slowly and clear chips often; basswood is stringy and can bind in self-centering bits.",
	},
	{
		id: "poplar",
		name: "Poplar",
		finishGrade: "Paint-grade",
		summary:
			"Widely stocked at local lumberyards, budget-friendly, and takes primer and enamel smoothly.",
		shopTip:
			"Ask for clear, kiln-dried FAS/Select boards with minimal green mineral streaks if using a light finish.",
	},
	{
		id: "soft-maple",
		name: "Soft Maple",
		finishGrade: "Paint or stain",
		summary:
			"Harder than poplar or basswood with crisp router edges and very little seasonal warp.",
		shopTip:
			"Use sharp carbide bits on the louver profile to avoid scorching along dense grain.",
	},
	{
		id: "cherry",
		name: "American Cherry",
		finishGrade: "Stain / clear finish",
		summary:
			"Warm reddish-brown hardwood that machines cleanly with louver-profiling router bits.",
		shopTip:
			"Request sapwood-free heartwood if matching existing trim; cherry darkens naturally with sunlight.",
	},
	{
		id: "white-oak",
		name: "White Oak",
		finishGrade: "Stain / clear finish",
		summary:
			"Architectural grain and high stiffness — great for taller panels, though noticeably heavier.",
		shopTip:
			"Rift-sawn or quartersawn 5/4 stock stays dead flat for long stiles; use sturdy hinges.",
	},
	{
		id: "walnut",
		name: "Black Walnut",
		finishGrade: "Stain / clear finish",
		summary:
			"Premium dark hardwood that finishes beautifully with oil or clear lacquer.",
		shopTip:
			"Order extra waste allowance (25%+) to color-match stiles, rails, and louver blanks from the same flitch.",
	},
];

export interface LumberInventoryRow {
	id: string;
	stockGroup: string;
	roughThickness: string;
	finishedDimensions: string;
	totalPieces: number;
	netLinearFeet: number;
	orderLinearFeet: number;
	netBoardFeet: number;
	orderBoardFeet: number;
	note: string;
}

export interface LumberEstimate {
	wastePercent: number;
	frameNetBoardFeet: number;
	frameOrderBoardFeet: number;
	louverNetBoardFeet: number;
	louverOrderBoardFeet: number;
	louverNetLinearFeet: number;
	louverOrderLinearFeet: number;
	totalOrderBoardFeet: number;
	preMilled36BlanksNeeded: number;
	rows: LumberInventoryRow[];
}

function roundUpHalf(val: number): number {
	return Math.ceil(val * 2) / 2;
}

function roundTenth(val: number): number {
	return Math.round(val * 10) / 10;
}

/**
 * Computes rough lumber requirements (5/4 for frames, 4/4 for louvers)
 * plus linear footage and pre-milled 36" blank alternatives.
 */
export function calculateLumberEstimate(
	plan: ShutterPlan,
	panelCount: number,
	wastePercent = 20,
): LumberEstimate {
	const wasteMultiplier = 1 + wastePercent / 100;
	const hasCenterRabbet = plan.assembly.centerMeetingRabbetApplied;
	const centerStilesQty = hasCenterRabbet ? 2 : 0;
	const standardStilesQty = 2 * panelCount - centerStilesQty;
	const topRailsQty = panelCount;
	const bottomRailsQty = panelCount;
	const louversQty = plan.louverCount * panelCount;

	const stileWidthIn = plan.stileWidthSixteenths / 16;
	const centerStileWidthIn = plan.assembly.centerStileWidthSixteenths / 16;
	const stileLenIn = plan.stileLengthSixteenths / 16;
	const topRailWidthIn = plan.topRailWidthSixteenths / 16;
	const bottomRailWidthIn = plan.bottomRailWidthSixteenths / 16;
	const railLenIn = plan.railLengthSixteenths / 16;
	const louverWidthIn = plan.louverWidthSixteenths / 16;
	const louverLenIn = plan.louverLengthSixteenths / 16;

	// 5/4 rough stock counts as 1.25" thick for board feet
	const stileNetBf =
		(standardStilesQty * 1.25 * stileWidthIn * stileLenIn +
			centerStilesQty * 1.25 * centerStileWidthIn * stileLenIn) /
		144;
	const topRailNetBf = (topRailsQty * 1.25 * topRailWidthIn * railLenIn) / 144;
	const bottomRailNetBf =
		(bottomRailsQty * 1.25 * bottomRailWidthIn * railLenIn) / 144;

	const stileNetLf = ((standardStilesQty + centerStilesQty) * stileLenIn) / 12;
	const topRailNetLf = (topRailsQty * railLenIn) / 12;
	const bottomRailNetLf = (bottomRailsQty * railLenIn) / 12;

	const frameNetBf = stileNetBf + topRailNetBf + bottomRailNetBf;
	const frameOrderBf = roundUpHalf(frameNetBf * wasteMultiplier);

	// 4/4 rough stock (1.0" nominal thickness) for louvers.
	// Assuming single-thickness planing (1 louver per 4/4 thickness) is conservative;
	// resawing 4/4 can yield 2 thin blanks if the shop has a bandsaw.
	const louverNetLf = (louversQty * louverLenIn) / 12;
	const louverOrderLf = roundTenth(louverNetLf * wasteMultiplier);
	const louverNetBf = (louversQty * 1.0 * louverWidthIn * louverLenIn) / 144;
	const louverOrderBf = roundUpHalf(louverNetBf * wasteMultiplier);

	// Pre-milled 36" louver blanks (how many blanks fit per 36" stick with 1/8" kerf)
	const perStick = Math.max(1, Math.floor(36 / (louverLenIn + 0.125)));
	const preMilled36BlanksNeeded = Math.ceil(
		(louversQty / perStick) * (1 + Math.min(wastePercent, 15) / 100),
	);

	const rows: LumberInventoryRow[] = [
		{
			id: "stiles-stock",
			stockGroup: hasCenterRabbet
				? "Stiles (incl. 2 rabbeted center)"
				: "Stiles (frame verticals)",
			roughThickness: "5/4 rough",
			finishedDimensions: hasCenterRabbet
				? `${formatSixteenths(plan.frameThicknessSixteenths)} × ${formatSixteenths(plan.stileWidthSixteenths)} / ${formatSixteenths(plan.assembly.centerStileWidthSixteenths)} × ${formatSixteenths(plan.stileLengthSixteenths)}`
				: `${formatSixteenths(plan.frameThicknessSixteenths)} × ${formatSixteenths(plan.stileWidthSixteenths)} × ${formatSixteenths(plan.stileLengthSixteenths)}`,
			totalPieces: standardStilesQty + centerStilesQty,
			netLinearFeet: roundTenth(stileNetLf),
			orderLinearFeet: roundTenth(stileNetLf * wasteMultiplier),
			netBoardFeet: roundTenth(stileNetBf),
			orderBoardFeet: roundTenth(stileNetBf * wasteMultiplier),
			note: hasCenterRabbet
				? `2 center stiles cut ${formatSixteenths(plan.assembly.centerStileWidthSixteenths)} wide for 3/8" overlap · min ${Math.ceil(stileLenIn + 2)}" boards`
				: `Needs straight boards at least ${Math.ceil(stileLenIn + 2)}" long`,
		},
		{
			id: "top-rails-stock",
			stockGroup: "Top rails",
			roughThickness: "5/4 rough",
			finishedDimensions: `${formatSixteenths(plan.frameThicknessSixteenths)} × ${formatSixteenths(plan.topRailWidthSixteenths)} × ${formatSixteenths(plan.railLengthSixteenths)}`,
			totalPieces: topRailsQty,
			netLinearFeet: roundTenth(topRailNetLf),
			orderLinearFeet: roundTenth(topRailNetLf * wasteMultiplier),
			netBoardFeet: roundTenth(topRailNetBf),
			orderBoardFeet: roundTenth(topRailNetBf * wasteMultiplier),
			note:
				plan.input.louverType === "movable"
					? 'Includes 5/16" closing rabbet'
					: "Flat inner edge",
		},
		{
			id: "bottom-rails-stock",
			stockGroup: "Bottom rails",
			roughThickness: "5/4 rough",
			finishedDimensions: `${formatSixteenths(plan.frameThicknessSixteenths)} × ${formatSixteenths(plan.bottomRailWidthSixteenths)} × ${formatSixteenths(plan.railLengthSixteenths)}`,
			totalPieces: bottomRailsQty,
			netLinearFeet: roundTenth(bottomRailNetLf),
			orderLinearFeet: roundTenth(bottomRailNetLf * wasteMultiplier),
			netBoardFeet: roundTenth(bottomRailNetBf),
			orderBoardFeet: roundTenth(bottomRailNetBf * wasteMultiplier),
			note:
				plan.input.louverType === "movable"
					? 'Includes 5/16" closing rabbet'
					: "Flat inner edge",
		},
		{
			id: "louvers-stock",
			stockGroup: `${formatSixteenths(plan.louverWidthSixteenths)} louver blanks`,
			roughThickness: "4/4 rough (or pre-milled)",
			finishedDimensions: `${formatSixteenths(plan.louverThicknessSixteenths)} × ${formatSixteenths(plan.louverWidthSixteenths)} × ${formatSixteenths(plan.louverLengthSixteenths)}`,
			totalPieces: louversQty,
			netLinearFeet: roundTenth(louverNetLf),
			orderLinearFeet: louverOrderLf,
			netBoardFeet: roundTenth(louverNetBf),
			orderBoardFeet: roundTenth(louverNetBf * wasteMultiplier),
			note: `Or ~${preMilled36BlanksNeeded} pre-milled 36" louver blanks (${perStick} per stick)`,
		},
	];

	return {
		wastePercent,
		frameNetBoardFeet: roundTenth(frameNetBf),
		frameOrderBoardFeet: frameOrderBf,
		louverNetBoardFeet: roundTenth(louverNetBf),
		louverOrderBoardFeet: louverOrderBf,
		louverNetLinearFeet: roundTenth(louverNetLf),
		louverOrderLinearFeet: louverOrderLf,
		totalOrderBoardFeet: roundUpHalf(frameOrderBf + louverOrderBf),
		preMilled36BlanksNeeded,
		rows,
	};
}

/**
 * Generates a plain-English quote request letter ready to email to a local
 * lumberyard or millwork / woodshop.
 */
export function buildWoodshopQuoteLetter(
	plan: ShutterPlan,
	panelCount: number,
	speciesId: WoodSpeciesId,
	wastePercent: number,
	millingMode: MillingMode,
): string {
	const species =
		WOOD_SPECIES.find((s) => s.id === speciesId) ?? WOOD_SPECIES[0];
	const est = calculateLumberEstimate(plan, panelCount, wastePercent);
	const panelWord = panelCount === 1 ? "shutter panel" : "shutter panels";
	const wStr = formatSixteenths(plan.input.widthSixteenths);
	const hStr = formatSixteenths(plan.input.heightSixteenths);
	const minStileBoardIn = Math.ceil(plan.stileLengthSixteenths / 16 + 2);
	const louverThickStr = formatSixteenths(plan.louverThicknessSixteenths);
	const louverWidthStr = formatSixteenths(plan.louverWidthSixteenths);

	const millingRequest =
		millingMode === "s4s"
			? [
					"Milling / surfacing requested:",
					`- Please quote S4S (surfaced four sides) stock milled to the finished thicknesses below: 1-1/16" thick for all frame pieces (stiles & rails) and ${louverThickStr} thick × ${louverWidthStr} wide for the louver blanks.`,
					"- If you also offer custom louver profiling (elliptical edges) or pre-milled louver blanks in this species, please let me know as an option.",
				].join("\n")
			: [
					"Lumber condition requested:",
					"- Kiln-dried rough lumber (FAS / Select grade, straight and flat). I plan to do the jointing, planing, and louver profiling in my own shop.",
					`- Please make sure the 5/4 boards for the stiles are clear and straight in lengths of at least ${minStileBoardIn}" (or multiples of that length).`,
				].join("\n");

	const extraMiddleRail = plan.middleRailRecommended
		? `\nNote: Since these panels are over 48" tall, I may also add 1 middle divider rail per panel (1-1/16" × ${formatSixteenths(plan.topRailWidthSixteenths)} × ${formatSixteenths(plan.railLengthSixteenths)}).`
		: "";

	const stileLines = plan.assembly.centerMeetingRabbetApplied
		? [
				`- Standard stiles: ${2 * panelCount - 2} pcs @ 1-1/16" × ${formatSixteenths(plan.stileWidthSixteenths)} × ${formatSixteenths(plan.stileLengthSixteenths)}`,
				`- Center-meeting stiles (for 3/8" overlapping rabbet): 2 pcs @ 1-1/16" × ${formatSixteenths(plan.assembly.centerStileWidthSixteenths)} × ${formatSixteenths(plan.stileLengthSixteenths)}`,
			]
		: [
				`- Stiles: ${2 * panelCount} pcs @ 1-1/16" × ${formatSixteenths(plan.stileWidthSixteenths)} × ${formatSixteenths(plan.stileLengthSixteenths)}`,
			];

	const tenonSuffix =
		plan.assembly.joinery === "mortise-tenon" &&
		plan.assembly.tenonLengthSixteenths > 0
			? ` (includes ${formatSixteenths(plan.assembly.tenonLengthSixteenths)} tenon each end)`
			: "";

	return [
		`Subject: Lumber quote request — ${panelCount} custom ${species.name.toLowerCase()} ${panelWord} (${wStr} × ${hStr})`,
		"",
		"Hi there,",
		"",
		`I'm building ${panelCount} custom interior ${plan.input.louverType} louver ${panelWord} (${wStr} wide × ${hStr} tall each) and would love a quote on kiln-dried ${species.name} (${species.finishGrade.toLowerCase()}).`,
		"",
		`Estimated lumber order (includes ${wastePercent}% waste allowance):`,
		`- 5/4 ${species.name} for frames (stiles & rails): ~${est.frameOrderBoardFeet} board feet (net ${est.frameNetBoardFeet} bf)`,
		`- 4/4 ${species.name} for louvers: ~${est.louverOrderBoardFeet} board feet / ~${est.louverOrderLinearFeet} linear feet at ${louverWidthStr} wide (net ${est.louverNetLinearFeet} lf)`,
		`- Total rough lumber estimate: ~${est.totalOrderBoardFeet} board feet`,
		"",
		`Finished parts list (${panelCount} ${panelCount === 1 ? "panel" : "panels"} total):`,
		...stileLines,
		`- Top rails: ${panelCount} pcs @ 1-1/16" × ${formatSixteenths(plan.topRailWidthSixteenths)} × ${formatSixteenths(plan.railLengthSixteenths)}${tenonSuffix}`,
		`- Bottom rails: ${panelCount} pcs @ 1-1/16" × ${formatSixteenths(plan.bottomRailWidthSixteenths)} × ${formatSixteenths(plan.railLengthSixteenths)}${tenonSuffix}`,
		`- Louvers: ${plan.louverCount * panelCount} pcs @ ${louverThickStr} × ${louverWidthStr} × ${formatSixteenths(plan.louverLengthSixteenths)}${extraMiddleRail}`,
		"",
		millingRequest,
		"",
		"Could you let me know current pricing per board foot (plus any milling fee if applicable), stock availability, and lead time for pickup?",
		"",
		"Thanks so much!",
	].join("\n");
}

