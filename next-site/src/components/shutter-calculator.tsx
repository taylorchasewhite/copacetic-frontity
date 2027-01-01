"use client";

import { useMemo, useState } from "react";
import {
	buildWoodshopQuoteLetter,
	calculateLumberEstimate,
	calculateShutter,
	FOLDING_LAYOUTS,
	formatSixteenths,
	SHUTTER_GLOSSARY,
	SHUTTER_LIMITS,
	WOOD_SPECIES,
	type ControlArmType,
	type FoldingLayout,
	type JoineryType,
	type LouverSize,
	type LouverType,
	type MillingMode,
	type ShutterPlan,
	type WoodSpeciesId,
} from "@/lib/shutter-calc";
import { FullWindowElevationSvg } from "./shutter-full-elevation";
import { ShutterSchematics } from "./shutter-schematics";

const LABEL_CLASS = "text-xs font-medium text-primary-600";

const FRACTION_OPTIONS: Array<{ value: number; label: string }> = [
	{ value: 0, label: '0"' },
	{ value: 1, label: '1/16"' },
	{ value: 2, label: '1/8"' },
	{ value: 3, label: '3/16"' },
	{ value: 4, label: '1/4"' },
	{ value: 5, label: '5/16"' },
	{ value: 6, label: '3/8"' },
	{ value: 7, label: '7/16"' },
	{ value: 8, label: '1/2"' },
	{ value: 9, label: '9/16"' },
	{ value: 10, label: '5/8"' },
	{ value: 11, label: '11/16"' },
	{ value: 12, label: '3/4"' },
	{ value: 13, label: '13/16"' },
	{ value: 14, label: '7/8"' },
	{ value: 15, label: '15/16"' },
];

const PRESETS: Array<{
	label: string;
	louverType: LouverType;
	louverSize: LouverSize;
	controlArm: ControlArmType;
	heightSixteenths: number;
	widthSixteenths: number;
}> = [
	{
		label: 'Rockler sample (36-1/16" × 24")',
		louverType: "movable",
		louverSize: 2.5,
		controlArm: "hidden",
		heightSixteenths: 36 * 16 + 1,
		widthSixteenths: 24 * 16,
	},
	{
		label: 'Compact café (24" × 12")',
		louverType: "movable",
		louverSize: 1.25,
		controlArm: "front",
		heightSixteenths: 24 * 16,
		widthSixteenths: 12 * 16,
	},
	{
		label: 'Plantation window (48" × 18")',
		louverType: "movable",
		louverSize: 3.5,
		controlArm: "hidden",
		heightSixteenths: 48 * 16,
		widthSixteenths: 18 * 16,
	},
	{
		label: 'Tall fixed panel (64" × 16")',
		louverType: "fixed",
		louverSize: 2.5,
		controlArm: "hidden",
		heightSixteenths: 64 * 16,
		widthSixteenths: 16 * 16,
	},
];

type BlueprintView = "both" | "front" | "side" | "full";
type GlossaryKey = keyof typeof SHUTTER_GLOSSARY;

function InfoTip({ termKey }: { termKey: GlossaryKey }) {
	const [open, setOpen] = useState(false);
	const entry = SHUTTER_GLOSSARY[termKey];

	return (
		<span className="relative inline-flex items-center align-middle">
			<button
				type="button"
				data-link-btn
				aria-label={`Explain ${entry.term}`}
				aria-expanded={open}
				onClick={() => setOpen((prev) => !prev)}
				onBlur={() => setOpen(false)}
				className="ml-1 inline-flex h-4 w-4 items-center justify-center rounded-full border border-primary-300 text-[10px] font-semibold leading-none text-primary-600 hover:border-[#0091ea] hover:text-[#0091ea]"
			>
				i
			</button>
			{open && (
				<span
					role="tooltip"
					data-tooltip-panel
					className="absolute bottom-full left-1/2 z-30 mb-2 w-64 -translate-x-1/2 rounded border border-primary-200 bg-white p-2.5 text-left text-xs font-normal leading-relaxed text-primary-800 shadow-md"
				>
					<span className="block font-semibold text-primary-900">
						{entry.term}
					</span>
					<span className="mt-0.5 block">{entry.definition}</span>
				</span>
			)}
		</span>
	);
}

function FrontElevationSvg({
	plan,
	tiltDeg,
}: {
	plan: ShutterPlan;
	tiltDeg: number;
}) {
	const hIn = plan.input.heightSixteenths / 16;
	const wIn = plan.input.widthSixteenths / 16;
	const stileIn = plan.stileWidthSixteenths / 16;
	const topIn = plan.topRailWidthSixteenths / 16;
	const botIn = plan.bottomRailWidthSixteenths / 16;
	const pitchIn = plan.louverPitchSixteenths / 16;
	const louverWidthIn = plan.louverWidthSixteenths / 16;
	const louverThickIn = plan.louverThicknessSixteenths / 16;

	// Scale dynamically so the shutter's physical aspect ratio (W : H) is always true to life.
	const maxDrawH = 420;
	const maxDrawW = 300;
	const pxPerIn = Math.min(maxDrawH / hIn, maxDrawW / wIn);

	const drawW = wIn * pxPerIn;
	const drawH = hIn * pxPerIn;
	const stilePx = stileIn * pxPerIn;
	const topPx = topIn * pxPerIn;
	const botPx = botIn * pxPerIn;
	const pitchPx = pitchIn * pxPerIn;

	const padLeft = 64;
	const padRight = 76;
	const padTop = 44;
	const padBottom = 42;

	const vbW = drawW + padLeft + padRight;
	const vbH = drawH + padTop + padBottom;
	const x0 = padLeft;
	const y0 = padTop;

	const effectiveAngleDeg = plan.input.louverType === "fixed" ? 35 : tiltDeg;
	const rad = (effectiveAngleDeg * Math.PI) / 180;
	// Apparent vertical height of a tilted louver viewed from the front:
	// thickness * cos(theta) + width * |sin(theta)|
	const projectedHIn =
		louverThickIn * Math.cos(rad) + louverWidthIn * Math.abs(Math.sin(rad));
	const slatHalfPx = Math.max(1.5, (projectedHIn * pxPerIn) / 2);

	const innerX = x0 + stilePx;
	const innerW = drawW - 2 * stilePx;
	const louverGapPx =
		plan.input.louverType === "movable" ? Math.max(1, (1 / 32) * pxPerIn) : 0;

	const louvers = Array.from({ length: plan.louverCount }, (_, i) => {
		const centerIn = topIn + pitchIn / 2 + i * pitchIn;
		return {
			index: i,
			cy: y0 + centerIn * pxPerIn,
		};
	});

	// Shade louvers subtly based on tilt direction (lighter when angled up, darker when closed down).
	const tiltFactor = Math.sin(rad);
	const slatFill =
		tiltFactor > 0.15
			? "#f3e3c6"
			: tiltFactor < -0.15
				? "#dfc59d"
				: "#ead4b0";

	const frontRodShiftPx = (louverWidthIn / 2) * Math.sin(rad) * pxPerIn * 0.45;
	const armX = x0 + drawW / 2;

	return (
		<svg
			viewBox={`0 0 ${vbW.toFixed(1)} ${vbH.toFixed(1)}`}
			className="mx-auto block h-auto max-h-[480px] w-auto max-w-full select-none"
			role="img"
			aria-label={`Front elevation of a ${formatSixteenths(plan.input.widthSixteenths)} wide by ${formatSixteenths(plan.input.heightSixteenths)} tall shutter with ${plan.louverCount} louvers`}
		>
			{/* Dimension: Overall width (top) */}
			<g stroke="#0091ea" strokeWidth="1" fill="#0091ea">
				<line x1={x0} y1={y0 - 22} x2={x0 + drawW} y2={y0 - 22} />
				<line x1={x0} y1={y0 - 28} x2={x0} y2={y0 - 6} />
				<line x1={x0 + drawW} y1={y0 - 28} x2={x0 + drawW} y2={y0 - 6} />
				<text
					x={x0 + drawW / 2}
					y={y0 - 27}
					textAnchor="middle"
					fontSize="11"
					fontWeight="600"
					stroke="none"
				>
					Width: {formatSixteenths(plan.input.widthSixteenths)}
				</text>
			</g>

			{/* Dimension: Overall height (left) */}
			<g stroke="#0091ea" strokeWidth="1" fill="#0091ea">
				<line x1={x0 - 24} y1={y0} x2={x0 - 24} y2={y0 + drawH} />
				<line x1={x0 - 30} y1={y0} x2={x0 - 6} y2={y0} />
				<line x1={x0 - 30} y1={y0 + drawH} x2={x0 - 6} y2={y0 + drawH} />
				<text
					x={x0 - 30}
					y={y0 + drawH / 2}
					textAnchor="middle"
					fontSize="11"
					fontWeight="600"
					stroke="none"
					transform={`rotate(-90 ${x0 - 30} ${y0 + drawH / 2})`}
				>
					Height: {formatSixteenths(plan.input.heightSixteenths)}
				</text>
			</g>

			{/* Opening backdrop behind louvers (shows light passing through when open) */}
			<rect
				x={innerX}
				y={y0 + topPx}
				width={innerW}
				height={Math.max(0, drawH - topPx - botPx)}
				fill={Math.abs(effectiveAngleDeg) < 35 ? "#f4f8fb" : "#e5e7eb"}
			/>

			{/* Louvers */}
			{louvers.map((l) => (
				<g key={l.index}>
					<rect
						x={innerX + louverGapPx}
						y={l.cy - slatHalfPx}
						width={Math.max(2, innerW - louverGapPx * 2)}
						height={slatHalfPx * 2}
						fill={slatFill}
						stroke="#8c6d46"
						strokeWidth="0.85"
					/>
					{/* Subtle center highlight line */}
					<line
						x1={innerX + louverGapPx + 1}
						y1={l.cy}
						x2={innerX + innerW - louverGapPx - 1}
						y2={l.cy}
						stroke="#b59469"
						strokeWidth="0.5"
						strokeDasharray={plan.input.louverType === "movable" ? "none" : "2 2"}
					/>
					{/* Pin center ticks on inside edge of left stile */}
					{plan.input.louverType === "movable" && (
						<circle
							cx={innerX - 2.5}
							cy={l.cy}
							r="1.3"
							fill="#0091ea"
						/>
					)}
				</g>
			))}

			{/* Hidden rear control arm (dashed stainless bar behind right edge of louvers) */}
			{plan.effectiveControlArm === "hidden" && louvers.length > 0 && (
				<line
					x1={innerX + innerW - Math.max(6, innerW * 0.08)}
					y1={louvers[0].cy}
					x2={innerX + innerW - Math.max(6, innerW * 0.08)}
					y2={louvers[louvers.length - 1].cy}
					stroke="#64748b"
					strokeWidth="2.5"
					strokeDasharray="4 2"
				/>
			)}

			{/* Front wood control arm (centered tilt rod) */}
			{plan.effectiveControlArm === "front" && louvers.length > 0 && (
				<rect
					x={armX - Math.max(2.5, pxPerIn * 0.18)}
					y={louvers[0].cy - slatHalfPx * 0.4 + frontRodShiftPx}
					width={Math.max(5, pxPerIn * 0.36)}
					height={
						Math.max(
							4,
							louvers[louvers.length - 1].cy - louvers[0].cy + slatHalfPx * 0.8,
						)
					}
					fill="#d8b989"
					stroke="#785a32"
					strokeWidth="0.9"
				/>
			)}

			{/* Frame: Top rail */}
			<rect
				x={innerX}
				y={y0}
				width={innerW}
				height={topPx}
				fill="#e6cca3"
				stroke="#6f5230"
				strokeWidth="1.2"
			/>

			{/* Frame: Bottom rail */}
			<rect
				x={innerX}
				y={y0 + drawH - botPx}
				width={innerW}
				height={botPx}
				fill="#e6cca3"
				stroke="#6f5230"
				strokeWidth="1.2"
			/>

			{/* Frame: Left stile */}
			<rect
				x={x0}
				y={y0}
				width={stilePx}
				height={drawH}
				fill="#ecd5b0"
				stroke="#6f5230"
				strokeWidth="1.2"
			/>

			{/* Frame: Right stile */}
			<rect
				x={x0 + drawW - stilePx}
				y={y0}
				width={stilePx}
				height={drawH}
				fill="#ecd5b0"
				stroke="#6f5230"
				strokeWidth="1.2"
			/>

			{/* Middle rail advisory dashed band when H > 48" */}
			{plan.middleRailRecommended && (
				<g>
					<line
						x1={x0 - 4}
						y1={y0 + drawH / 2}
						x2={x0 + drawW + 4}
						y2={y0 + drawH / 2}
						stroke="#f4c100"
						strokeWidth="2"
						strokeDasharray="5 3"
					/>
				</g>
			)}

			{/* Right-side rail callouts */}
			<g stroke="#64748b" strokeWidth="0.9" fill="#334155" fontSize="10">
				{/* Top rail width */}
				<line x1={x0 + drawW + 5} y1={y0} x2={x0 + drawW + 18} y2={y0} />
				<line
					x1={x0 + drawW + 5}
					y1={y0 + topPx}
					x2={x0 + drawW + 18}
					y2={y0 + topPx}
				/>
				<line
					x1={x0 + drawW + 12}
					y1={y0}
					x2={x0 + drawW + 12}
					y2={y0 + topPx}
				/>
				<text x={x0 + drawW + 22} y={y0 + topPx / 2 + 3} stroke="none">
					Top {formatSixteenths(plan.topRailWidthSixteenths)}
				</text>

				{/* Bottom rail width */}
				<line
					x1={x0 + drawW + 5}
					y1={y0 + drawH - botPx}
					x2={x0 + drawW + 18}
					y2={y0 + drawH - botPx}
				/>
				<line
					x1={x0 + drawW + 5}
					y1={y0 + drawH}
					x2={x0 + drawW + 18}
					y2={y0 + drawH}
				/>
				<line
					x1={x0 + drawW + 12}
					y1={y0 + drawH - botPx}
					x2={x0 + drawW + 12}
					y2={y0 + drawH}
				/>
				<text
					x={x0 + drawW + 22}
					y={y0 + drawH - botPx / 2 + 3}
					stroke="none"
				>
					Bot {formatSixteenths(plan.bottomRailWidthSixteenths)}
				</text>

				{/* Louver count badge on right center */}
				<text
					x={x0 + drawW + 10}
					y={y0 + drawH / 2 + 3}
					stroke="none"
					fill="#0091ea"
					fontWeight="600"
				>
					{plan.louverCount} louvers
				</text>
			</g>

			{/* Bottom callout: Stile width + Rail length */}
			<g fill="#475569" fontSize="10">
				<text x={x0 + drawW / 2} y={y0 + drawH + 18} textAnchor="middle">
					Stiles: {formatSixteenths(plan.stileWidthSixteenths)} ea · Rails:{" "}
					{formatSixteenths(plan.railLengthSixteenths)} · Louvers:{" "}
					{formatSixteenths(plan.louverLengthSixteenths)}
				</text>
				{plan.topPinOffsetSixteenths !== null && (
					<text
						x={x0 + drawW / 2}
						y={y0 + drawH + 32}
						textAnchor="middle"
						fill="#0091ea"
					>
						First pin: {formatSixteenths(plan.topPinOffsetSixteenths)} from top ·
						Pitch: {formatSixteenths(plan.louverPitchSixteenths)}
					</text>
				)}
			</g>
		</svg>
	);
}

function SideSectionSvg({
	plan,
	tiltDeg,
}: {
	plan: ShutterPlan;
	tiltDeg: number;
}) {
	// Show a clean zoomed cutaway of the top rail + up to 6 louvers so the geometry,
	// louver pitch, pin centers, and hidden/front control arm are crystal clear.
	const shownCount = Math.min(plan.louverCount, 6);
	const pitchIn = plan.louverPitchSixteenths / 16;
	const louverWidthIn = plan.louverWidthSixteenths / 16;
	const louverThickIn = plan.louverThicknessSixteenths / 16;
	const frameThickIn = plan.frameThicknessSixteenths / 16; // 1-1/16"
	const topIn = Math.min(plan.topRailWidthSixteenths / 16, 3.5);

	const totalIn = topIn + shownCount * pitchIn + 1.2;
	const pxPerIn = Math.min(38, 360 / totalIn);

	const frameX = 84;
	const frameW = frameThickIn * pxPerIn;
	const y0 = 42;
	const topPx = topIn * pxPerIn;
	const pitchPx = pitchIn * pxPerIn;

	const minJambDepthIn = plan.jambClearance.minJambDepthSixteenths / 16;
	const jambGlassX = frameX + minJambDepthIn * pxPerIn;
	const vbW = Math.max(225, Math.ceil(jambGlassX + 28));
	const vbH = Math.max(270, totalIn * pxPerIn + 74);

	const effectiveAngleDeg = plan.input.louverType === "fixed" ? 35 : tiltDeg;
	const rad = (effectiveAngleDeg * Math.PI) / 180;

	const pinX = frameX + frameW / 2;
	const louverLenPx = louverWidthIn * pxPerIn;
	const louverThickPx = Math.max(4, louverThickIn * pxPerIn);

	const louverCenters = Array.from({ length: shownCount }, (_, i) => {
		return y0 + topPx + pitchPx / 2 + i * pitchPx;
	});

	// Control arm attachment points on the louver edges
	const rearOffset = louverLenPx * 0.44;
	const frontOffset = -louverLenPx * 0.44;
	const rearDx = Math.cos(rad) * rearOffset;
	const rearDy = Math.sin(rad) * rearOffset;
	const frontDx = Math.cos(rad) * frontOffset;
	const frontDy = Math.sin(rad) * frontOffset;

	return (
		<svg
			viewBox={`0 0 ${vbW} ${vbH.toFixed(1)}`}
			className="mx-auto block h-auto max-h-[480px] w-auto max-w-full select-none"
			role="img"
			aria-label={`Side cross-section showing ${formatSixteenths(plan.louverWidthSixteenths)} louvers spaced at ${formatSixteenths(plan.louverPitchSixteenths)} pitch tilted at ${effectiveAngleDeg} degrees`}
		>
			{/* Labels: Front vs Rear */}
			<text x={frameX - 34} y={16} fontSize="10" fill="#64748b" textAnchor="middle">
				Front
			</text>
			<text
				x={frameX + frameW + 34}
				y={16}
				fontSize="10"
				fill="#64748b"
				textAnchor="middle"
			>
				Rear (window)
			</text>

			{/* Minimum inside-mount window jamb depth callout */}
			<g stroke="#0091ea" strokeWidth="1" fill="#0091ea" fontSize="9.5">
				<line x1={frameX} y1={24} x2={frameX} y2={38} />
				<line x1={jambGlassX} y1={24} x2={jambGlassX} y2={38} />
				<line x1={frameX} y1={30} x2={jambGlassX} y2={30} />
				<rect
					x={(frameX + jambGlassX) / 2 - 42}
					y={22}
					width={84}
					height={13}
					fill="#ffffff"
					stroke="none"
				/>
				<text
					x={(frameX + jambGlassX) / 2}
					y={32}
					textAnchor="middle"
					fontWeight="600"
					stroke="none"
				>
					Jamb ≥ {formatSixteenths(plan.jambClearance.minJambDepthSixteenths)}
				</text>
			</g>

			{/* Window glass / sash clearance plane */}
			<rect
				x={jambGlassX}
				y={y0}
				width={5}
				height={vbH - y0 - 30}
				fill="#bae6fd"
				fillOpacity={0.65}
			/>
			<line
				x1={jambGlassX}
				y1={y0}
				x2={jambGlassX}
				y2={vbH - 30}
				stroke="#0284c7"
				strokeWidth="1.2"
				strokeDasharray="4 2"
			/>
			<text
				x={jambGlassX + 12}
				y={y0 + (vbH - y0 - 30) / 2}
				textAnchor="middle"
				fontSize="9"
				fill="#0369a1"
				transform={`rotate(-90 ${jambGlassX + 12} ${y0 + (vbH - y0 - 30) / 2})`}
			>
				Window glass / sash
			</text>

			{/* Stile outline (background reference) */}
			<rect
				x={frameX}
				y={y0}
				width={frameW}
				height={vbH - y0 - 30}
				fill="#f8f5ef"
				stroke="#94a3b8"
				strokeWidth="1"
				strokeDasharray="3 2"
			/>

			{/* Top rail cutaway */}
			<rect
				x={frameX}
				y={y0}
				width={frameW}
				height={topPx}
				fill="#e6cca3"
				stroke="#6f5230"
				strokeWidth="1.2"
			/>

			{/* Hidden stainless control arm on rear edge */}
			{plan.effectiveControlArm === "hidden" && louverCenters.length > 1 && (
				<line
					x1={pinX + rearDx}
					y1={louverCenters[0] + rearDy}
					x2={pinX + rearDx}
					y2={louverCenters[louverCenters.length - 1] + rearDy}
					stroke="#475569"
					strokeWidth="3"
					strokeLinecap="round"
				/>
			)}

			{/* Front wood control arm on front edge */}
			{plan.effectiveControlArm === "front" && louverCenters.length > 1 && (
				<line
					x1={pinX + frontDx - 5}
					y1={louverCenters[0] + frontDy}
					x2={pinX + frontDx - 5}
					y2={louverCenters[louverCenters.length - 1] + frontDy}
					stroke="#b48a54"
					strokeWidth="5"
					strokeLinecap="round"
				/>
			)}

			{/* Rotated louver cross-sections */}
			{louverCenters.map((cy, idx) => (
				<g key={idx}>
					<g transform={`translate(${pinX} ${cy}) rotate(${effectiveAngleDeg})`}>
						<rect
							x={-louverLenPx / 2}
							y={-louverThickPx / 2}
							width={louverLenPx}
							height={louverThickPx}
							rx={louverThickPx / 2}
							fill="#ead4b0"
							stroke="#6f5230"
							strokeWidth="1.1"
						/>
					</g>
					{/* Pivot pin center */}
					<circle cx={pinX} cy={cy} r="2.2" fill="#0091ea" />
					{/* Hidden arm pin */}
					{plan.effectiveControlArm === "hidden" && (
						<circle
							cx={pinX + rearDx}
							cy={cy + rearDy}
							r="2"
							fill="#1e293b"
						/>
					)}
					{/* Front arm staple */}
					{plan.effectiveControlArm === "front" && (
						<circle
							cx={pinX + frontDx - 2}
							cy={cy + frontDy}
							r="1.8"
							fill="#475569"
						/>
					)}
				</g>
			))}

			{/* Pitch callout between louver 1 & 2 */}
			{louverCenters.length >= 2 && (
				<g stroke="#0091ea" strokeWidth="1" fill="#0091ea" fontSize="10">
					<line
						x1={16}
						y1={louverCenters[0]}
						x2={32}
						y2={louverCenters[0]}
					/>
					<line
						x1={16}
						y1={louverCenters[1]}
						x2={32}
						y2={louverCenters[1]}
					/>
					<line
						x1={22}
						y1={louverCenters[0]}
						x2={22}
						y2={louverCenters[1]}
					/>
					<text
						x={26}
						y={(louverCenters[0] + louverCenters[1]) / 2 + 3}
						stroke="none"
						fontWeight="600"
					>
						{formatSixteenths(plan.louverPitchSixteenths)}
					</text>
				</g>
			)}

			<text
				x={vbW / 2}
				y={vbH - 10}
				textAnchor="middle"
				fontSize="10"
				fill="#475569"
			>
				Side cutaway ({shownCount} of {plan.louverCount} louvers ·{" "}
				{effectiveAngleDeg}°)
			</text>
		</svg>
	);
}

export function ShutterCalculator() {
	const [louverType, setLouverType] = useState<LouverType>("movable");
	const [louverSize, setLouverSize] = useState<LouverSize>(2.5);
	const [controlArm, setControlArm] = useState<ControlArmType>("hidden");
	const [heightSixteenths, setHeightSixteenths] = useState<number>(36 * 16 + 1); // 36-1/16"
	const [widthSixteenths, setWidthSixteenths] = useState<number>(24 * 16); // 24"
	const [panelCount, setPanelCount] = useState<number>(1);
	const [foldingLayout, setFoldingLayout] =
		useState<FoldingLayout>("single-left");
	const [centerMeetingRabbet, setCenterMeetingRabbet] = useState<boolean>(true);
	const [joinery, setJoinery] = useState<JoineryType>("dowel");
	const [tenonLengthSixteenths, setTenonLengthSixteenths] =
		useState<number>(12); // 3/4"
	const [tiltDeg, setTiltDeg] = useState<number>(25);
	const [foldPercent, setFoldPercent] = useState<number>(0);
	const [viewMode, setViewMode] = useState<BlueprintView>("both");
	const [copied, setCopied] = useState<boolean>(false);
	const [speciesId, setSpeciesId] = useState<WoodSpeciesId>("basswood");
	const [wastePercent, setWastePercent] = useState<number>(20);
	const [millingMode, setMillingMode] = useState<MillingMode>("rough");
	const [copiedLetter, setCopiedLetter] = useState<boolean>(false);

	const plan = useMemo(
		() =>
			calculateShutter({
				louverType,
				louverSize,
				controlArm,
				heightSixteenths,
				widthSixteenths,
				panelCount,
				joinery,
				tenonLengthSixteenths,
				foldingLayout,
				centerMeetingRabbet,
			}),
		[
			louverType,
			louverSize,
			controlArm,
			heightSixteenths,
			widthSixteenths,
			panelCount,
			joinery,
			tenonLengthSixteenths,
			foldingLayout,
			centerMeetingRabbet,
		],
	);

	function selectFoldingLayout(nextLayout: FoldingLayout) {
		setFoldingLayout(nextLayout);
		const spec = FOLDING_LAYOUTS.find((l) => l.id === nextLayout);
		if (spec) {
			setPanelCount(spec.defaultPanelCount);
		}
	}

	const selectedSpecies =
		WOOD_SPECIES.find((s) => s.id === speciesId) ?? WOOD_SPECIES[0];

	const lumberEstimate = useMemo(
		() => calculateLumberEstimate(plan, panelCount, wastePercent),
		[plan, panelCount, wastePercent],
	);

	const quoteLetter = useMemo(
		() =>
			buildWoodshopQuoteLetter(
				plan,
				panelCount,
				speciesId,
				wastePercent,
				millingMode,
			),
		[plan, panelCount, speciesId, wastePercent, millingMode],
	);

	const hWhole = Math.floor(plan.input.heightSixteenths / 16);
	const hFrac = plan.input.heightSixteenths % 16;
	const wWhole = Math.floor(plan.input.widthSixteenths / 16);
	const wFrac = plan.input.widthSixteenths % 16;

	function updateHeight(whole: number, frac: number) {
		const clampedWhole = Math.max(
			SHUTTER_LIMITS.minHeightInches,
			Math.min(SHUTTER_LIMITS.maxHeightInches, whole),
		);
		const safeFrac =
			clampedWhole === SHUTTER_LIMITS.maxHeightInches ? 0 : frac;
		setHeightSixteenths(clampedWhole * 16 + safeFrac);
	}

	function updateWidth(whole: number, frac: number) {
		const clampedWhole = Math.max(
			SHUTTER_LIMITS.minWidthInches,
			Math.min(SHUTTER_LIMITS.maxWidthInches, whole),
		);
		const safeFrac =
			clampedWhole === SHUTTER_LIMITS.maxWidthInches ? 0 : frac;
		setWidthSixteenths(clampedWhole * 16 + safeFrac);
	}

	function applyPreset(preset: (typeof PRESETS)[number]) {
		setLouverType(preset.louverType);
		setLouverSize(preset.louverSize);
		setControlArm(preset.controlArm);
		setHeightSixteenths(preset.heightSixteenths);
		setWidthSixteenths(preset.widthSixteenths);
	}

	async function copyCutList() {
		const lines = [
			`Shutter cut list (${formatSixteenths(plan.input.widthSixteenths)} W × ${formatSixteenths(plan.input.heightSixteenths)} H, ${formatSixteenths(plan.louverWidthSixteenths)} ${plan.input.louverType} louvers${plan.effectiveControlArm ? `, ${plan.effectiveControlArm} control arm` : ""}${panelCount > 1 ? `, ${panelCount} panels` : ""})`,
			"",
			...plan.cutList.map((item) => {
				const dims =
					item.thicknessSixteenths > 0
						? `${formatSixteenths(item.thicknessSixteenths)} × ${formatSixteenths(item.widthSixteenths)} × ${formatSixteenths(item.lengthSixteenths)}`
						: formatSixteenths(item.lengthSixteenths);
				return `- ${item.part}: qty ${item.totalQty} — ${dims}`;
			}),
		];
		try {
			await navigator.clipboard.writeText(lines.join("\n"));
			setCopied(true);
			window.setTimeout(() => setCopied(false), 2000);
		} catch {
			// Ignore clipboard failures in restricted contexts.
		}
	}

	async function copyQuoteLetter() {
		try {
			await navigator.clipboard.writeText(quoteLetter);
			setCopiedLetter(true);
			window.setTimeout(() => setCopiedLetter(false), 2000);
		} catch {
			// Ignore clipboard failures in restricted contexts.
		}
	}

	const requiredHardware = plan.hardware.filter((h) => h.category === "hardware");
	const optionalTools = plan.hardware.filter((h) => h.category !== "hardware");

	const quoteSubject = quoteLetter.split("\n")[0]?.replace(/^Subject:\s*/, "") ?? "Lumber quote request";
	const quoteBody = quoteLetter.split("\n").slice(2).join("\n");
	const mailtoHref = `mailto:?subject=${encodeURIComponent(quoteSubject)}&body=${encodeURIComponent(quoteBody)}`;

	return (
		<div data-app-surface="shutter-calculator" className="not-prose my-6 space-y-6">
			{/* Top summary strip */}
			<section className="rounded-md border border-primary-200 bg-white p-4 md:p-5">
				<div className="flex flex-wrap items-baseline justify-between gap-2">
					<div>
						<h2 className="font-heading text-xl font-bold text-primary-900">
							{formatSixteenths(plan.input.widthSixteenths)} ×{" "}
							{formatSixteenths(plan.input.heightSixteenths)}{" "}
							{plan.input.louverType} shutter
						</h2>
						<p className="mt-0.5 text-sm text-primary-600">
							{plan.louverCount} louvers at{" "}
							{formatSixteenths(plan.louverWidthSixteenths)} width ·{" "}
							{plan.effectiveControlArm
								? `${plan.effectiveControlArm === "hidden" ? "Hidden stainless" : "Front wood"} control arm`
								: "Fixed angle"}
							{panelCount > 1 ? ` · ${panelCount} panels` : ""}
						</p>
					</div>
					<div className="flex flex-wrap items-center gap-2">
						<button
							type="button"
							onClick={copyCutList}
							className="rounded border border-primary-200 bg-primary-50 px-3 py-1 text-xs font-medium text-primary-800 hover:bg-primary-100"
						>
							{copied ? "Copied cut list" : "Copy cut list"}
						</button>
						<button
							type="button"
							onClick={() => window.print()}
							className="rounded border border-primary-200 bg-primary-50 px-3 py-1 text-xs font-medium text-primary-800 hover:bg-primary-100"
						>
							Print plan
						</button>
					</div>
				</div>

				{/* Key flat stats */}
				<div className="mt-4 grid grid-cols-2 gap-4 border-t border-primary-100 pt-4 sm:grid-cols-5">
					<div>
						<div className={LABEL_CLASS}>
							Louvers <InfoTip termKey="pitch" />
						</div>
						<div className="mt-0.5 text-2xl font-bold text-primary-900">
							{plan.louverCount}
						</div>
						<div className="text-xs text-primary-500">
							{formatSixteenths(plan.louverLengthSixteenths)} long ·{" "}
							{formatSixteenths(plan.louverPitchSixteenths)} pitch
						</div>
					</div>
					<div>
						<div className={LABEL_CLASS}>
							Top rail <InfoTip termKey="rail" />
						</div>
						<div className="mt-0.5 text-2xl font-bold text-primary-900">
							{formatSixteenths(plan.topRailWidthSixteenths)}
						</div>
						<div className="text-xs text-primary-500">
							Length {formatSixteenths(plan.railLengthSixteenths)}
						</div>
					</div>
					<div>
						<div className={LABEL_CLASS}>Bottom rail</div>
						<div className="mt-0.5 text-2xl font-bold text-primary-900">
							{formatSixteenths(plan.bottomRailWidthSixteenths)}
						</div>
						<div className="text-xs text-primary-500">
							{plan.math.bottomCapped
								? "At max rail cap"
								: "Absorbs remainder"}
						</div>
					</div>
					<div>
						<div className={LABEL_CLASS}>
							{plan.controlArmLengthSixteenths !== null
								? "Hidden control arm"
								: "Stiles"}
							<InfoTip
								termKey={
									plan.controlArmLengthSixteenths !== null
										? "controlArm"
										: "stile"
								}
							/>
						</div>
						<div className="mt-0.5 text-2xl font-bold text-primary-900">
							{plan.controlArmLengthSixteenths !== null
								? formatSixteenths(plan.controlArmLengthSixteenths)
								: formatSixteenths(plan.stileWidthSixteenths)}
						</div>
						<div className="text-xs text-primary-500">
							{plan.controlArmLengthSixteenths !== null
								? "Stainless bar length"
								: `2 × ${formatSixteenths(plan.stileLengthSixteenths)} tall`}
						</div>
					</div>
					<div>
						<div className={LABEL_CLASS}>
							Min jamb depth <InfoTip termKey="jambDepth" />
						</div>
						<div className="mt-0.5 text-2xl font-bold text-primary-900">
							{formatSixteenths(plan.jambClearance.minJambDepthSixteenths)}
						</div>
						<div className="text-xs text-primary-500">
							{plan.jambClearance.rearProjectionSixteenths > 0
								? `+${formatSixteenths(plan.jambClearance.rearProjectionSixteenths)} behind frame`
								: "Fits inside frame"}
						</div>
					</div>
				</div>

				{plan.middleRailRecommended && (
					<div className="mt-4 flex items-start gap-2 rounded border border-[#f4c100] bg-[#f4c100]/10 px-3 py-2 text-xs text-primary-900">
						<span className="mt-0.5 inline-block h-2.5 w-2.5 shrink-0 rounded-full bg-[#f4c100]" />
						<span>
							<strong>Middle rail recommended:</strong> Rockler recommends
							adding a divider rail on shutters taller than 48&quot; for
							rigidity and split louver control.{" "}
							<InfoTip termKey="middleRail" />
						</span>
					</div>
				)}
			</section>

			{/* Main interactive workspace: Visual Blueprint first on mobile, side-by-side on desktop */}
			<div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
				{/* Live scaled blueprint (first on mobile so results lead) */}
				<section
					data-shutter-panel
					className="rounded-md border border-primary-200 bg-white p-4 md:p-5 lg:order-2 lg:col-span-7"
				>
					<div className="flex flex-wrap items-center justify-between gap-2 border-b border-primary-100 pb-3">
						<div className="flex items-center gap-3">
							<button
								type="button"
								data-tab-btn={viewMode === "both" ? "active" : "inactive"}
								onClick={() => setViewMode("both")}
								className={`pb-1 text-sm font-medium ${
									viewMode === "both"
										? "border-b-2 border-[#0091ea] text-[#0091ea]"
										: "text-primary-600 hover:text-primary-900"
								}`}
							>
								Front &amp; side
							</button>
							<button
								type="button"
								data-tab-btn={viewMode === "front" ? "active" : "inactive"}
								onClick={() => setViewMode("front")}
								className={`pb-1 text-sm font-medium ${
									viewMode === "front"
										? "border-b-2 border-[#0091ea] text-[#0091ea]"
										: "text-primary-600 hover:text-primary-900"
								}`}
							>
								Front elevation
							</button>
							<button
								type="button"
								data-tab-btn={viewMode === "side" ? "active" : "inactive"}
								onClick={() => setViewMode("side")}
								className={`pb-1 text-sm font-medium ${
									viewMode === "side"
										? "border-b-2 border-[#0091ea] text-[#0091ea]"
										: "text-primary-600 hover:text-primary-900"
								}`}
							>
								Side cutaway
							</button>
							<button
								type="button"
								data-tab-btn={viewMode === "full" ? "active" : "inactive"}
								onClick={() => setViewMode("full")}
								className={`pb-1 text-sm font-medium ${
									viewMode === "full"
										? "border-b-2 border-[#0091ea] text-[#0091ea]"
										: "text-primary-600 hover:text-primary-900"
								}`}
							>
								All panels (folding)
							</button>
						</div>
						<span className="text-xs text-primary-500">
							{viewMode === "full"
								? `Opening ${formatSixteenths(plan.assembly.totalOpeningWidthSixteenths)} × ${formatSixteenths(plan.input.heightSixteenths)}`
								: `Live aspect ratio (${(wWhole + wFrac / 16).toFixed(1)} : ${(hWhole + hFrac / 16).toFixed(1)})`}
						</span>
					</div>

					{/* Interactive fold slider (when viewing All panels) */}
					{viewMode === "full" && (
						<div className="mt-3 flex flex-wrap items-center justify-between gap-3">
							<label className="flex flex-1 items-center gap-3">
								<span className={LABEL_CLASS}>Fold open</span>
								<input
									type="range"
									min={0}
									max={100}
									step={1}
									value={foldPercent}
									onChange={(e) => setFoldPercent(Number(e.target.value))}
									className="h-1.5 flex-1 accent-[#0091ea]"
								/>
								<span className="w-16 text-right text-xs font-medium text-primary-700">
									{foldPercent === 0
										? "Closed"
										: foldPercent === 100
											? "Open"
											: `${foldPercent}%`}
								</span>
							</label>
							<div className="flex items-center gap-1.5">
								<button
									type="button"
									data-link-btn
									onClick={() => setFoldPercent(0)}
									className="text-xs text-[#0091ea] hover:underline"
								>
									Closed
								</button>
								<span className="text-primary-300">·</span>
								<button
									type="button"
									data-link-btn
									onClick={() => setFoldPercent(55)}
									className="text-xs text-[#0091ea] hover:underline"
								>
									Half
								</button>
								<span className="text-primary-300">·</span>
								<button
									type="button"
									data-link-btn
									onClick={() => setFoldPercent(100)}
									className="text-xs text-[#0091ea] hover:underline"
								>
									Folded
								</button>
							</div>
						</div>
					)}

					{/* Interactive louver tilt slider */}
					<div className="mt-3 flex flex-wrap items-center justify-between gap-3">
						<label className="flex flex-1 items-center gap-3">
							<span className={LABEL_CLASS}>Louver tilt</span>
							<input
								type="range"
								min={-72}
								max={72}
								step={1}
								disabled={plan.input.louverType === "fixed"}
								value={plan.input.louverType === "fixed" ? 35 : tiltDeg}
								onChange={(e) => setTiltDeg(Number(e.target.value))}
								className="h-1.5 flex-1 accent-[#0091ea]"
							/>
							<span className="w-16 text-right text-xs font-medium text-primary-700">
								{plan.input.louverType === "fixed"
									? "35° fixed"
									: tiltDeg === 0
										? "0° open"
										: `${tiltDeg > 0 ? "+" : ""}${tiltDeg}°`}
							</span>
						</label>
						{plan.input.louverType === "movable" && (
							<div className="flex items-center gap-1.5">
								<button
									type="button"
									data-link-btn
									onClick={() => setTiltDeg(0)}
									className="text-xs text-[#0091ea] hover:underline"
								>
									Open
								</button>
								<span className="text-primary-300">·</span>
								<button
									type="button"
									data-link-btn
									onClick={() => setTiltDeg(68)}
									className="text-xs text-[#0091ea] hover:underline"
								>
									Closed
								</button>
							</div>
						)}
					</div>

					{/* SVG canvas */}
					{viewMode === "full" ? (
						<div className="mt-4">
							<FullWindowElevationSvg
								plan={plan}
								tiltDeg={tiltDeg}
								foldPercent={foldPercent}
							/>
						</div>
					) : (
						<div className="mt-4 grid grid-cols-1 items-center gap-4 sm:grid-cols-12">
							{(viewMode === "both" || viewMode === "front") && (
								<div
									className={
										viewMode === "both" ? "sm:col-span-7" : "sm:col-span-12"
									}
								>
									<FrontElevationSvg plan={plan} tiltDeg={tiltDeg} />
								</div>
							)}
							{(viewMode === "both" || viewMode === "side") && (
								<div
									className={
										viewMode === "both" ? "sm:col-span-5" : "sm:col-span-12"
									}
								>
									<SideSectionSvg plan={plan} tiltDeg={tiltDeg} />
								</div>
							)}
						</div>
					)}
				</section>

				{/* Interactive Controls */}
				<section className="rounded-md border border-primary-200 bg-white p-4 md:p-5 lg:order-1 lg:col-span-5">
					<div className="space-y-4">
						{/* Quick presets */}
						<div>
							<div className={LABEL_CLASS}>Quick presets</div>
							<div className="mt-1.5 flex flex-wrap gap-1.5">
								{PRESETS.map((preset) => (
									<button
										key={preset.label}
										type="button"
										onClick={() => applyPreset(preset)}
										className="rounded border border-primary-200 bg-primary-50 px-2 py-1 text-xs text-primary-700 hover:border-[#0091ea] hover:text-[#0091ea]"
									>
										{preset.label}
									</button>
								))}
							</div>
						</div>

						{/* Louver type */}
						<div>
							<div className={LABEL_CLASS}>Louver type</div>
							<div className="mt-1.5 grid grid-cols-2 gap-2">
								{(["movable", "fixed"] as const).map((type) => (
									<button
										key={type}
										type="button"
										aria-pressed={louverType === type}
										onClick={() => setLouverType(type)}
										className={`rounded border px-3 py-2 text-sm font-medium ${
											louverType === type
												? "border-[#0091ea] bg-[#0091ea]/10 text-[#0068a8]"
												: "border-primary-200 bg-white text-primary-700 hover:bg-primary-50"
										}`}
									>
										{type === "movable" ? "Movable louvers" : "Fixed louvers"}
									</button>
								))}
							</div>
						</div>

						{/* Louver size */}
						<div>
							<div className={LABEL_CLASS}>
								Louver size <InfoTip termKey="pitch" />
							</div>
							<div className="mt-1.5 grid grid-cols-3 gap-2">
								{([1.25, 2.5, 3.5] as const).map((size) => (
									<button
										key={size}
										type="button"
										aria-pressed={louverSize === size}
										onClick={() => setLouverSize(size)}
										className={`rounded border px-2 py-2 text-sm font-medium ${
											louverSize === size
												? "border-[#0091ea] bg-[#0091ea]/10 text-[#0068a8]"
												: "border-primary-200 bg-white text-primary-700 hover:bg-primary-50"
										}`}
									>
										{size === 1.25 ? '1-1/4"' : size === 2.5 ? '2-1/2"' : '3-1/2"'}
									</button>
								))}
							</div>
						</div>

						{/* Control arm */}
						{louverType === "movable" && (
							<div>
								<div className={LABEL_CLASS}>
									Control arm <InfoTip termKey="controlArm" />
								</div>
								<div className="mt-1.5 grid grid-cols-2 gap-2">
									<button
										type="button"
										disabled={louverSize === 1.25}
										aria-pressed={plan.effectiveControlArm === "hidden"}
										onClick={() => setControlArm("hidden")}
										className={`rounded border px-3 py-2 text-sm font-medium ${
											louverSize === 1.25
												? "cursor-not-allowed border-primary-100 bg-primary-50 text-primary-400"
												: plan.effectiveControlArm === "hidden"
													? "border-[#0091ea] bg-[#0091ea]/10 text-[#0068a8]"
													: "border-primary-200 bg-white text-primary-700 hover:bg-primary-50"
										}`}
									>
										Hidden (rear)
									</button>
									<button
										type="button"
										aria-pressed={plan.effectiveControlArm === "front"}
										onClick={() => setControlArm("front")}
										className={`rounded border px-3 py-2 text-sm font-medium ${
											plan.effectiveControlArm === "front"
												? "border-[#0091ea] bg-[#0091ea]/10 text-[#0068a8]"
												: "border-primary-200 bg-white text-primary-700 hover:bg-primary-50"
										}`}
									>
										Front (wood rod)
									</button>
								</div>
								{louverSize === 1.25 && (
									<p className="mt-1 text-xs text-primary-500">
										1-1/4&quot; movable louvers use the front wood control arm.
									</p>
								)}
							</div>
						)}

						{/* Height control */}
						<div>
							<div className="flex items-baseline justify-between">
								<label htmlFor="shutter-height-slider" className={LABEL_CLASS}>
									Shutter height (12&quot; – 80&quot;)
								</label>
								<span className="text-sm font-semibold text-primary-900">
									{formatSixteenths(plan.input.heightSixteenths)}
								</span>
							</div>
							<input
								id="shutter-height-slider"
								type="range"
								min={SHUTTER_LIMITS.minHeightSixteenths}
								max={SHUTTER_LIMITS.maxHeightSixteenths}
								step={1}
								value={plan.input.heightSixteenths}
								onChange={(e) => setHeightSixteenths(Number(e.target.value))}
								className="mt-1.5 h-1.5 w-full accent-[#0091ea]"
							/>
							<div className="mt-2 grid grid-cols-2 gap-2">
								<label className="flex items-center gap-1.5 text-xs text-primary-600">
									<span>Inches</span>
									<input
										type="number"
										min={SHUTTER_LIMITS.minHeightInches}
										max={SHUTTER_LIMITS.maxHeightInches}
										value={hWhole}
										onChange={(e) =>
											updateHeight(Number(e.target.value) || 12, hFrac)
										}
										className="w-full rounded border border-primary-200 px-2 py-1 text-sm text-primary-900"
									/>
								</label>
								<label className="flex items-center gap-1.5 text-xs text-primary-600">
									<span>Fraction</span>
									<select
										value={hFrac}
										disabled={hWhole === SHUTTER_LIMITS.maxHeightInches}
										onChange={(e) =>
											updateHeight(hWhole, Number(e.target.value))
										}
										className="w-full rounded border border-primary-200 px-2 py-1 text-sm text-primary-900"
									>
										{FRACTION_OPTIONS.map((opt) => (
											<option key={opt.value} value={opt.value}>
												{opt.label}
											</option>
										))}
									</select>
								</label>
							</div>
						</div>

						{/* Width control */}
						<div>
							<div className="flex items-baseline justify-between">
								<label htmlFor="shutter-width-slider" className={LABEL_CLASS}>
									Shutter width (8&quot; – 24&quot;)
								</label>
								<span className="text-sm font-semibold text-primary-900">
									{formatSixteenths(plan.input.widthSixteenths)}
								</span>
							</div>
							<input
								id="shutter-width-slider"
								type="range"
								min={SHUTTER_LIMITS.minWidthSixteenths}
								max={SHUTTER_LIMITS.maxWidthSixteenths}
								step={1}
								value={plan.input.widthSixteenths}
								onChange={(e) => setWidthSixteenths(Number(e.target.value))}
								className="mt-1.5 h-1.5 w-full accent-[#0091ea]"
							/>
							<div className="mt-2 grid grid-cols-2 gap-2">
								<label className="flex items-center gap-1.5 text-xs text-primary-600">
									<span>Inches</span>
									<input
										type="number"
										min={SHUTTER_LIMITS.minWidthInches}
										max={SHUTTER_LIMITS.maxWidthInches}
										value={wWhole}
										onChange={(e) =>
											updateWidth(Number(e.target.value) || 8, wFrac)
										}
										className="w-full rounded border border-primary-200 px-2 py-1 text-sm text-primary-900"
									/>
								</label>
								<label className="flex items-center gap-1.5 text-xs text-primary-600">
									<span>Fraction</span>
									<select
										value={wFrac}
										disabled={wWhole === SHUTTER_LIMITS.maxWidthInches}
										onChange={(e) =>
											updateWidth(wWhole, Number(e.target.value))
										}
										className="w-full rounded border border-primary-200 px-2 py-1 text-sm text-primary-900"
									>
										{FRACTION_OPTIONS.map((opt) => (
											<option key={opt.value} value={opt.value}>
												{opt.label}
											</option>
										))}
									</select>
								</label>
							</div>
						</div>

						{/* Folding layout & hinging */}
						<div>
							<div className="flex items-baseline justify-between">
								<span className={LABEL_CLASS}>Folding layout</span>
								<button
									type="button"
									data-link-btn
									onClick={() => setViewMode("full")}
									className="text-xs text-[#0091ea] hover:underline"
								>
									Preview all panels
								</button>
							</div>
							<div className="mt-1.5 grid grid-cols-2 gap-1.5">
								{FOLDING_LAYOUTS.map((opt) => (
									<button
										key={opt.id}
										type="button"
										aria-pressed={foldingLayout === opt.id}
										onClick={() => selectFoldingLayout(opt.id)}
										className={`rounded border px-2 py-1.5 text-left text-xs font-medium ${
											foldingLayout === opt.id
												? "border-[#0091ea] bg-[#0091ea]/10 text-[#0068a8]"
												: "border-primary-200 bg-white text-primary-700 hover:bg-primary-50"
										}`}
									>
										{opt.label}
									</button>
								))}
							</div>
							{plan.assembly.hasCenterMeeting && (
								<label className="mt-2 flex items-start gap-2 text-xs text-primary-700">
									<input
										type="checkbox"
										checked={centerMeetingRabbet}
										onChange={(e) =>
											setCenterMeetingRabbet(e.target.checked)
										}
										className="mt-0.5 accent-[#0091ea]"
									/>
									<span>
										Add 3/8&quot; center-meeting rabbet (+3/16&quot; on 2
										center stiles to block light){" "}
										<InfoTip termKey="centerRabbet" />
									</span>
								</label>
							)}
						</div>

						{/* Frame joinery (dowels vs. mortise & tenon) */}
						<div>
							<div className={LABEL_CLASS}>
								Frame joinery <InfoTip termKey="mortiseTenon" />
							</div>
							<div className="mt-1.5 grid grid-cols-2 gap-2">
								<button
									type="button"
									aria-pressed={joinery === "dowel"}
									onClick={() => setJoinery("dowel")}
									className={`rounded border px-2.5 py-1.5 text-xs font-medium ${
										joinery === "dowel"
											? "border-[#0091ea] bg-[#0091ea]/10 text-[#0068a8]"
											: "border-primary-200 bg-white text-primary-700 hover:bg-primary-50"
									}`}
								>
									Dowels / loose tenons
								</button>
								<button
									type="button"
									aria-pressed={joinery === "mortise-tenon"}
									onClick={() => setJoinery("mortise-tenon")}
									className={`rounded border px-2.5 py-1.5 text-xs font-medium ${
										joinery === "mortise-tenon"
											? "border-[#0091ea] bg-[#0091ea]/10 text-[#0068a8]"
											: "border-primary-200 bg-white text-primary-700 hover:bg-primary-50"
									}`}
								>
									Mortise &amp; tenon
								</button>
							</div>
							{joinery === "mortise-tenon" && (
								<div className="mt-2 flex items-center justify-between gap-2">
									<span className="text-xs text-primary-600">
										Tenon length (each end)
									</span>
									<div className="flex gap-1">
										{[8, 10, 12, 16].map((len16) => (
											<button
												key={len16}
												type="button"
												aria-pressed={tenonLengthSixteenths === len16}
												onClick={() => setTenonLengthSixteenths(len16)}
												className={`rounded border px-2 py-1 text-xs font-medium ${
													tenonLengthSixteenths === len16
														? "border-[#0091ea] bg-[#0091ea]/10 text-[#0068a8]"
														: "border-primary-200 bg-white text-primary-700 hover:bg-primary-50"
												}`}
											>
												{formatSixteenths(len16)}
											</button>
										))}
									</div>
								</div>
							)}
						</div>

						{/* Panel multiplier */}
						<div>
							<div className={LABEL_CLASS}>Panels to build</div>
							<div className="mt-1.5 grid grid-cols-4 gap-2">
								{[1, 2, 4, 6].map((count) => (
									<button
										key={count}
										type="button"
										aria-pressed={panelCount === count}
										onClick={() => setPanelCount(count)}
										className={`rounded border px-2 py-1.5 text-sm font-medium ${
											panelCount === count
												? "border-[#0091ea] bg-[#0091ea]/10 text-[#0068a8]"
												: "border-primary-200 bg-white text-primary-700 hover:bg-primary-50"
										}`}
									>
										{count} {count === 1 ? "panel" : "panels"}
									</button>
								))}
							</div>
						</div>
					</div>
				</section>
			</div>

			{/* Cut list table */}
			<section className="rounded-md border border-primary-200 bg-white p-4 md:p-5">
				<div className="flex flex-wrap items-baseline justify-between gap-2">
					<h3 className="font-heading text-lg font-bold text-primary-900">
						Cut list
						{panelCount > 1 ? ` (${panelCount} panels total)` : " (1 panel)"}
					</h3>
					<span className="text-xs text-primary-500">
						All frame parts milled from 5/4 stock (1-1/16&quot; thick)
						<InfoTip termKey="pinClearance" />
					</span>
				</div>
				<div className="mt-3 overflow-x-auto">
					<table className="w-full border-collapse text-left text-sm">
						<thead>
							<tr className="border-b border-primary-200 text-xs font-medium text-primary-600">
								<th className="py-2 pr-4">Part</th>
								<th className="py-2 pr-4">Qty</th>
								<th className="py-2 pr-4">Thickness</th>
								<th className="py-2 pr-4">Width</th>
								<th className="py-2 pr-4">Length</th>
								<th className="py-2">Notes</th>
							</tr>
						</thead>
						<tbody className="divide-y divide-primary-100 text-primary-900">
							{plan.cutList.map((row) => (
								<tr key={row.id}>
									<td className="py-2.5 pr-4 font-medium">{row.part}</td>
									<td className="py-2.5 pr-4 tabular-nums">
										{row.totalQty}
										{panelCount > 1 && (
											<span className="ml-1 text-xs text-primary-500">
												({row.qtyPerPanel}/ea)
											</span>
										)}
									</td>
									<td className="py-2.5 pr-4 tabular-nums">
										{row.thicknessSixteenths > 0
											? formatSixteenths(row.thicknessSixteenths)
											: "—"}
									</td>
									<td className="py-2.5 pr-4 tabular-nums">
										{row.widthSixteenths > 0
											? formatSixteenths(row.widthSixteenths)
											: "—"}
									</td>
									<td className="py-2.5 pr-4 font-semibold tabular-nums">
										{formatSixteenths(row.lengthSixteenths)}
									</td>
									<td className="py-2.5 text-xs text-primary-600">{row.note}</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>

				{plan.topPinOffsetSixteenths !== null &&
					plan.bottomPinOffsetSixteenths !== null && (
						<div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 border-t border-primary-100 pt-3 text-xs text-primary-700">
							<span>
								<strong>Top stile pin center:</strong>{" "}
								{formatSixteenths(plan.topPinOffsetSixteenths)} from top of stile
							</span>
							<span>
								<strong>Bottom stile pin center:</strong>{" "}
								{formatSixteenths(plan.bottomPinOffsetSixteenths)} from bottom of
								stile
							</span>
							<span>
								<strong>Pin spacing:</strong>{" "}
								{formatSixteenths(plan.louverPitchSixteenths)} on center
							</span>
						</div>
					)}
			</section>

			{/* Rockler Hardware & Tooling reference */}
			<section className="rounded-md border border-primary-200 bg-white p-4 md:p-5">
				<div className="flex flex-wrap items-baseline justify-between gap-2">
					<h3 className="font-heading text-lg font-bold text-primary-900">
						Rockler hardware &amp; part numbers
					</h3>
					<a
						href="https://shutters.rockler.com/louver.cfc?method=start&louverType=m&louverSize=2"
						target="_blank"
						rel="noopener noreferrer"
						className="text-xs text-[#0091ea] hover:underline"
					>
						Original Rockler Custom Shutter Wizard ↗
					</a>
				</div>
				{requiredHardware.length > 0 ? (
					<div className="mt-3 overflow-x-auto">
						<table className="w-full border-collapse text-left text-sm">
							<thead>
								<tr className="border-b border-primary-200 text-xs font-medium text-primary-600">
									<th className="py-2 pr-4">Rockler SKU</th>
									<th className="py-2 pr-4">Hardware item</th>
									<th className="py-2 pr-4">Pieces needed</th>
									<th className="py-2 pr-4">Packs</th>
									<th className="py-2">Notes</th>
								</tr>
							</thead>
							<tbody className="divide-y divide-primary-100 text-primary-900">
								{requiredHardware.map((hw) => (
									<tr key={hw.sku}>
										<td className="py-2.5 pr-4 font-mono text-xs">
											<a
												href={hw.url}
												target="_blank"
												rel="noopener noreferrer"
												className="text-[#0091ea] hover:underline"
											>
												#{hw.sku}
											</a>
										</td>
										<td className="py-2.5 pr-4 font-medium">
											{hw.name}
											{hw.sku === "46388" && <InfoTip termKey="tensionPin" />}
										</td>
										<td className="py-2.5 pr-4 tabular-nums">{hw.totalQty}</td>
										<td className="py-2.5 pr-4 font-semibold tabular-nums">
											{hw.packsNeeded}
										</td>
										<td className="py-2.5 text-xs text-primary-600">{hw.note}</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				) : (
					<p className="mt-2 text-sm text-primary-600">
						1-1/4&quot; fixed louvers fit directly into 5/16&quot; routed
						mortise slots in the stiles — no louver pins required.
					</p>
				)}

				{optionalTools.length > 0 && (
					<details className="mt-3 border-t border-primary-100 pt-3">
						<summary className="cursor-pointer text-xs font-medium text-primary-700 hover:text-primary-900">
							Optional Rockler jigs &amp; router bits ({optionalTools.length})
						</summary>
						<ul className="mt-2 space-y-1.5 text-xs text-primary-700">
							{optionalTools.map((tool) => (
								<li key={tool.sku} className="flex flex-wrap gap-x-2">
									<a
										href={tool.url}
										target="_blank"
										rel="noopener noreferrer"
										className="font-mono text-[#0091ea] hover:underline"
									>
										#{tool.sku}
									</a>
									<span className="font-medium text-primary-900">
										{tool.name}
									</span>
									<span className="text-primary-500">— {tool.note}</span>
								</li>
							))}
						</ul>
					</details>
				)}
			</section>

			{/* Detailed Joinery & Shop Schematics */}
			<ShutterSchematics
				plan={plan}
				rabbetTip={<InfoTip termKey="rabbet" />}
				beadTip={<InfoTip termKey="beadDetail" />}
			/>

			{/* Wood & Lumber Ordering Guide + Woodshop Quote Letter */}
			<section className="rounded-md border border-primary-200 bg-white p-4 md:p-5">
				<div className="flex flex-wrap items-baseline justify-between gap-2">
					<div>
						<h3 className="text-base font-semibold text-primary-900">
							Lumber order &amp; woodshop quote letter
						</h3>
						<p className="mt-0.5 text-xs text-primary-500">
							Estimated rough stock for {panelCount}{" "}
							{panelCount === 1 ? "panel" : "panels"} with{" "}
							{lumberEstimate.wastePercent}% waste allowance{" "}
							<InfoTip termKey="boardFoot" />
						</p>
					</div>
					<span
						data-badge
						className="inline-flex items-center rounded-full bg-primary-100 px-2.5 py-0.5 text-xs font-medium text-primary-800"
					>
						{selectedSpecies.finishGrade}
					</span>
				</div>

				{/* Species, waste & milling controls */}
				<div className="mt-4 grid grid-cols-1 gap-4 border-t border-primary-100 pt-4 md:grid-cols-12">
					<div className="md:col-span-7">
						<div className={LABEL_CLASS}>Wood species</div>
						<div className="mt-1.5 flex flex-wrap gap-1.5">
							{WOOD_SPECIES.map((sp) => (
								<button
									key={sp.id}
									type="button"
									aria-pressed={speciesId === sp.id}
									onClick={() => setSpeciesId(sp.id)}
									className={`rounded border px-2.5 py-1 text-xs font-medium ${
										speciesId === sp.id
											? "border-[#0091ea] bg-[#0091ea]/10 text-[#0068a8]"
											: "border-primary-200 bg-white text-primary-700 hover:bg-primary-50"
									}`}
								>
									{sp.name}
								</button>
							))}
						</div>
						<p className="mt-2 text-xs text-primary-700">
							<strong>{selectedSpecies.name}:</strong>{" "}
							{selectedSpecies.summary}{" "}
							<span className="text-primary-500">
								Tip: {selectedSpecies.shopTip}
							</span>
						</p>
					</div>

					<div className="space-y-3 md:col-span-5">
						<div>
							<div className={LABEL_CLASS}>Waste allowance</div>
							<div className="mt-1.5 grid grid-cols-4 gap-1.5">
								{[15, 20, 25, 30].map((pct) => (
									<button
										key={pct}
										type="button"
										aria-pressed={wastePercent === pct}
										onClick={() => setWastePercent(pct)}
										className={`rounded border px-2 py-1 text-xs font-medium ${
											wastePercent === pct
												? "border-[#0091ea] bg-[#0091ea]/10 text-[#0068a8]"
												: "border-primary-200 bg-white text-primary-700 hover:bg-primary-50"
										}`}
									>
										{pct}%
									</button>
								))}
							</div>
						</div>

						<div>
							<div className={LABEL_CLASS}>
								Milling request <InfoTip termKey="s4s" />
							</div>
							<div className="mt-1.5 grid grid-cols-2 gap-1.5">
								<button
									type="button"
									aria-pressed={millingMode === "rough"}
									onClick={() => setMillingMode("rough")}
									className={`rounded border px-2.5 py-1 text-xs font-medium ${
										millingMode === "rough"
											? "border-[#0091ea] bg-[#0091ea]/10 text-[#0068a8]"
											: "border-primary-200 bg-white text-primary-700 hover:bg-primary-50"
									}`}
								>
									Rough lumber
								</button>
								<button
									type="button"
									aria-pressed={millingMode === "s4s"}
									onClick={() => setMillingMode("s4s")}
									className={`rounded border px-2.5 py-1 text-xs font-medium ${
										millingMode === "s4s"
											? "border-[#0091ea] bg-[#0091ea]/10 text-[#0068a8]"
											: "border-primary-200 bg-white text-primary-700 hover:bg-primary-50"
									}`}
								>
									S4S / milled by shop
								</button>
							</div>
						</div>
					</div>
				</div>

				{/* Flat lumber summary stats */}
				<div className="mt-4 grid grid-cols-2 gap-4 border-t border-primary-100 pt-4 sm:grid-cols-4">
					<div>
						<div className={LABEL_CLASS}>5/4 frame stock</div>
						<div className="mt-0.5 text-xl font-bold text-primary-900">
							{lumberEstimate.frameOrderBoardFeet} bf
						</div>
						<div className="text-xs text-primary-500">
							Net {lumberEstimate.frameNetBoardFeet} bf · stiles &amp; rails
						</div>
					</div>
					<div>
						<div className={LABEL_CLASS}>4/4 louver stock</div>
						<div className="mt-0.5 text-xl font-bold text-primary-900">
							{lumberEstimate.louverOrderBoardFeet} bf
						</div>
						<div className="text-xs text-primary-500">
							{lumberEstimate.louverOrderLinearFeet} linear ft @{" "}
							{formatSixteenths(plan.louverWidthSixteenths)}
						</div>
					</div>
					<div>
						<div className={LABEL_CLASS}>Total rough order</div>
						<div className="mt-0.5 text-xl font-bold text-primary-900">
							{lumberEstimate.totalOrderBoardFeet} bf
						</div>
						<div className="text-xs text-primary-500">
							Includes {lumberEstimate.wastePercent}% waste
						</div>
					</div>
					<div>
						<div className={LABEL_CLASS}>Pre-milled alternative</div>
						<div className="mt-0.5 text-xl font-bold text-primary-900">
							{lumberEstimate.preMilled36BlanksNeeded} sticks
						</div>
						<div className="text-xs text-primary-500">
							36&quot; pre-shaped louver blanks
						</div>
					</div>
				</div>

				{/* Lumber & Parts Inventory Table */}
				<div className="mt-4 overflow-x-auto border-t border-primary-100 pt-4">
					<table className="w-full border-collapse text-left text-sm">
						<thead>
							<tr className="border-b border-primary-200 text-xs font-medium text-primary-600">
								<th className="py-2 pr-3">Stock group</th>
								<th className="py-2 pr-3">Rough stock</th>
								<th className="py-2 pr-3">Finished size</th>
								<th className="py-2 pr-3">Pcs</th>
								<th className="py-2 pr-3">Linear ft</th>
								<th className="py-2 pr-3">Order bf</th>
								<th className="py-2">Notes</th>
							</tr>
						</thead>
						<tbody className="divide-y divide-primary-100">
							{lumberEstimate.rows.map((row) => (
								<tr key={row.id}>
									<td className="py-2 pr-3 font-medium text-primary-900">
										{row.stockGroup}
									</td>
									<td className="py-2 pr-3 text-primary-700">
										{row.roughThickness}
									</td>
									<td className="py-2 pr-3 font-mono text-xs text-primary-900">
										{row.finishedDimensions}
									</td>
									<td className="py-2 pr-3 text-primary-800">
										{row.totalPieces}
									</td>
									<td className="py-2 pr-3 text-primary-800">
										{row.orderLinearFeet} ft
									</td>
									<td className="py-2 pr-3 font-semibold text-primary-900">
										{row.orderBoardFeet} bf
									</td>
									<td className="py-2 text-xs text-primary-500">{row.note}</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>

				{/* Ready-to-send Woodshop Quote Letter */}
				<div className="mt-5 border-t border-primary-100 pt-4">
					<div className="flex flex-wrap items-center justify-between gap-2">
						<div>
							<h4 className="text-sm font-semibold text-primary-900">
								Ready-to-send woodshop quote letter
							</h4>
							<p className="text-xs text-primary-500">
								Copy and email this to a local lumberyard or millwork shop for
								pricing
							</p>
						</div>
						<div className="flex flex-wrap items-center gap-2">
							<button
								type="button"
								onClick={copyQuoteLetter}
								className="rounded border border-primary-200 bg-primary-50 px-3 py-1 text-xs font-medium text-primary-800 hover:bg-primary-100"
							>
								{copiedLetter ? "Copied quote letter" : "Copy quote letter"}
							</button>
							<a
								href={mailtoHref}
								className="rounded border border-primary-200 bg-white px-3 py-1 text-xs font-medium text-[#0091ea] hover:bg-primary-50"
							>
								Open in email ↗
							</a>
						</div>
					</div>
					<pre className="mt-3 max-h-80 overflow-y-auto whitespace-pre-wrap rounded border border-primary-200 bg-primary-50/60 p-3.5 font-sans text-xs leading-relaxed text-primary-900">
						{quoteLetter}
					</pre>
				</div>
			</section>

			{/* Collapsible "How the math works" section (collapsed by default) */}
			<section className="rounded-md border border-primary-200 bg-white p-4 md:p-5">
				<details>
					<summary className="cursor-pointer font-heading text-base font-bold text-primary-900">
						How the math works (live breakdown for your current shutter)
					</summary>
					<div className="mt-4 space-y-4 border-t border-primary-100 pt-4 text-sm leading-relaxed text-primary-800">
						<p>
							Every dimension above is computed in exact{" "}
							<strong>1/16&quot; integer steps</strong> so there is zero
							floating-point rounding drift, following the geometry of the{" "}
							<a
								href="https://shutters.rockler.com/louver.cfc?method=start&louverType=m&louverSize=2"
								target="_blank"
								rel="noopener noreferrer"
								className="text-[#0091ea] hover:underline"
							>
								Rockler Custom Shutter Wizard
							</a>
							. Here is the exact sequence running for your{" "}
							<strong>
								{formatSixteenths(plan.input.widthSixteenths)} ×{" "}
								{formatSixteenths(plan.input.heightSixteenths)}
							</strong>{" "}
							panel:
						</p>

						<ol className="list-decimal space-y-3 pl-5">
							<li>
								<strong>Louver count (N):</strong> Subtract the minimum combined
								rail allowance (
								<code>
									{formatSixteenths(plan.math.minRailAllowanceSixteenths)}
								</code>{" "}
								for {formatSixteenths(plan.louverWidthSixteenths)} louvers) from
								the overall height, then divide by the louver pitch (
								<code>{formatSixteenths(plan.louverPitchSixteenths)}</code>)
								and round down:
								<div className="mt-1 rounded bg-primary-50 px-3 py-1.5 font-mono text-xs text-primary-900">
									N = floor(({formatSixteenths(plan.input.heightSixteenths)} −{" "}
									{formatSixteenths(plan.math.minRailAllowanceSixteenths)}) /{" "}
									{formatSixteenths(plan.louverPitchSixteenths)}) ={" "}
									<strong>{plan.louverCount} louvers</strong>
								</div>
							</li>

							<li>
								<strong>Rail height split (top vs. bottom):</strong> The{" "}
								{plan.louverCount} louvers occupy{" "}
								<code>
									{formatSixteenths(
										plan.louverCount * plan.louverPitchSixteenths,
									)}
								</code>{" "}
								of vertical height, leaving{" "}
								<code>
									{formatSixteenths(plan.math.remainingForRailsSixteenths)}
								</code>{" "}
								for the top and bottom rails combined.
								{plan.math.bottomCapSixteenths ? (
									<>
										{" "}
										For {formatSixteenths(plan.louverWidthSixteenths)} louvers,
										the top rail starts at{" "}
										<code>
											{formatSixteenths(plan.math.movableTopBaseSixteenths)}
										</code>{" "}
										(movable) and the bottom rail grows until it hits its cap of{" "}
										<code>
											{formatSixteenths(plan.math.bottomCapSixteenths)}
										</code>
										; any extra height past that cap widens the top rail.
										{plan.math.bottomCapped
											? " Your current height is in that top-rail-growth phase."
											: " Your current height is below the cap, so the bottom rail absorbs the remainder."}
									</>
								) : (
									<>
										{" "}
										For 1-1/4&quot; louvers, the top rail stays fixed at{" "}
										<code>
											{formatSixteenths(plan.topRailWidthSixteenths)}
										</code>{" "}
										and the bottom rail takes the rest.
									</>
								)}
								{plan.math.fixedTopOffsetApplied && (
									<span className="mt-1 block text-xs text-primary-600">
										Note on fixed 2-1/2&quot; &amp; 3-1/2&quot; louvers:
										Rockler&apos;s wizard shifts the top rail down by{" "}
										<code>5/16&quot;</code> relative to movable louvers
										{plan.math.fixedTopQuirkDropApplied
											? " (and keeps the bottom rail at its cap once capped, which this calculator matches exactly)."
											: " and adds that 5/16\" to the bottom rail."}
									</span>
								)}
							</li>

							<li>
								<strong>Rail &amp; louver length:</strong> The shoulder-to-shoulder
								opening between the two{" "}
								<code>{formatSixteenths(plan.stileWidthSixteenths)}</code>{" "}
								stiles is{" "}
								<code>
									{formatSixteenths(plan.input.widthSixteenths)} − 2 ×{" "}
									{formatSixteenths(plan.stileWidthSixteenths)} ={" "}
									{formatSixteenths(plan.assembly.railShoulderLengthSixteenths)}
								</code>
								.{" "}
								{plan.assembly.joinery === "mortise-tenon" && (
									<>
										With mortise &amp; tenon joinery active, we add{" "}
										<code>
											2 ×{" "}
											{formatSixteenths(plan.assembly.tenonLengthSixteenths)}
										</code>{" "}
										to the rail cut length →{" "}
										<strong>
											{formatSixteenths(plan.railLengthSixteenths)}
										</strong>
										, while louvers still derive from the shoulder-to-shoulder
										opening.{" "}
									</>
								)}
								{plan.input.louverType === "movable" ? (
									<>
										Movable louvers subtract <code>1/16&quot;</code> (
										<code>1/32&quot;</code> nylon pin shoulder on each end) →{" "}
										<strong>
											{formatSixteenths(plan.louverLengthSixteenths)}
										</strong>
										.
									</>
								) : plan.input.louverSize === 1.25 ? (
									<>
										1-1/4&quot; fixed louvers add <code>5/8&quot;</code> (
										<code>5/16&quot;</code> routed mortise into each stile) →{" "}
										<strong>
											{formatSixteenths(plan.louverLengthSixteenths)}
										</strong>
										.
									</>
								) : (
									<>
										2-1/2&quot; and 3-1/2&quot; fixed louvers use two fixed pins
										per end with no shoulder gap, so they match the
										shoulder-to-shoulder opening →{" "}
										<strong>
											{formatSixteenths(plan.louverLengthSixteenths)}
										</strong>
										.
									</>
								)}
								{plan.assembly.centerMeetingRabbetApplied && (
									<span className="mt-1 block text-xs text-primary-600">
										Center-meeting rabbet active: 2 center stiles are milled{" "}
										<code>3/16&quot;</code> wider (
										<code>
											{formatSixteenths(
												plan.assembly.centerStileWidthSixteenths,
											)}
										</code>
										) so opposing <code>3/8&quot;</code> rabbets overlap cleanly
										and block light between adjoining panels.
									</span>
								)}
							</li>

							{plan.controlArmLengthSixteenths !== null && (
								<li>
									<strong>Hidden stainless control arm:</strong> Spans from the
									first louver pin to the last louver pin plus{" "}
									<code>5/16&quot;</code> total end margin:
									<div className="mt-1 rounded bg-primary-50 px-3 py-1.5 font-mono text-xs text-primary-900">
										({plan.louverCount} − 1) ×{" "}
										{formatSixteenths(plan.louverPitchSixteenths)} + 5/16&quot;
										={" "}
										<strong>
											{formatSixteenths(plan.controlArmLengthSixteenths)}
										</strong>
									</div>
								</li>
							)}
						</ol>
					</div>
				</details>
			</section>
		</div>
	);
}
