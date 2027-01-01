"use client";

import {
	FOLDING_LAYOUTS,
	formatSixteenths,
	type FoldingLayout,
	type ShutterPlan,
} from "@/lib/shutter-calc";

const WOOD_FILL = "#eedcc2";
const WOOD_STROKE = "#8c6d46";
const DIM_COLOR = "#0091ea";
const HINGE_FILL = "#64748b";
const HINGE_STROKE = "#334155";
const MUTED_COLOR = "#6b7280";

interface FullElevationProps {
	plan: ShutterPlan;
	tiltDeg: number;
	foldPercent: number;
}

function getLayoutPanelCount(layout: FoldingLayout): number {
	const spec = FOLDING_LAYOUTS.find((l) => l.id === layout);
	return spec ? spec.defaultPanelCount : 1;
}

export function FullWindowElevationSvg({
	plan,
	tiltDeg,
	foldPercent,
}: FullElevationProps) {
	const layout = plan.assembly.foldingLayout;
	const displayPanels = getLayoutPanelCount(layout);
	const isCenterMeeting = plan.assembly.hasCenterMeeting;
	const hasRabbet = plan.assembly.centerMeetingRabbetApplied;

	const panelWIn = plan.input.widthSixteenths / 16;
	const panelHIn = plan.input.heightSixteenths / 16;
	const totalWIn = displayPanels * panelWIn;

	// Scale elevation to fit cleanly inside the top portion of a 560×420 canvas
	const maxElevW = 430;
	const maxElevH = 195;
	const scale = Math.min(maxElevW / totalWIn, maxElevH / panelHIn);

	const pW = panelWIn * scale;
	const pH = panelHIn * scale;
	const gapPx = 3;
	const centerGapPx = hasRabbet ? 0 : 4;

	// Compute x-positions for each panel in closed state
	const panelXs: number[] = [];
	let cursorX = 0;
	for (let i = 0; i < displayPanels; i++) {
		panelXs.push(cursorX);
		cursorX += pW;
		if (i < displayPanels - 1) {
			const isCenterSeam =
				isCenterMeeting && i === Math.floor(displayPanels / 2) - 1;
			cursorX += isCenterSeam ? centerGapPx : gapPx;
		}
	}
	const totalElevW = cursorX;
	const originX = (560 - totalElevW) / 2;
	const originY = 44 + (maxElevH - pH) / 2;

	// Stile & rail proportional dimensions in px
	const stilePx = Math.max(4, (plan.stileWidthSixteenths / 16) * scale);
	const topRailPx = Math.max(5, (plan.topRailWidthSixteenths / 16) * scale);
	const botRailPx = Math.max(5, (plan.bottomRailWidthSixteenths / 16) * scale);

	// Exact louver tilt projection matching FrontElevationSvg
	const louverWidthIn = plan.louverWidthSixteenths / 16;
	const louverThickIn = plan.louverThicknessSixteenths / 16;
	const topIn = plan.topRailWidthSixteenths / 16;
	const pitchIn = plan.louverPitchSixteenths / 16;

	const effectiveAngleDeg = plan.input.louverType === "fixed" ? 35 : tiltDeg;
	const rad = (effectiveAngleDeg * Math.PI) / 180;
	const projectedHIn =
		louverThickIn * Math.cos(rad) + louverWidthIn * Math.abs(Math.sin(rad));
	const slatHalfPx = Math.max(1.1, (projectedHIn * scale) / 2);

	const tiltFactor = Math.sin(rad);
	const slatFill =
		tiltFactor > 0.15
			? "#f3e3c6"
			: tiltFactor < -0.15
				? "#dfc59d"
				: "#ead4b0";
	const openingFill = Math.abs(effectiveAngleDeg) < 35 ? "#f4f8fb" : "#e5e7eb";
	const frontRodShiftPx = (louverWidthIn / 2) * Math.sin(rad) * scale * 0.45;
	const louverCentersY = Array.from({ length: plan.louverCount }, (_, i) => {
		const centerIn = topIn + pitchIn / 2 + i * pitchIn;
		return originY + centerIn * scale;
	});

	// Fold angle for top-down plan view (0 -> 1.0)
	const t = Math.max(0, Math.min(1, foldPercent / 100));
	const singleAngle = t * ((125 * Math.PI) / 180); // up to 125° swing
	const bifoldAngle = t * ((82 * Math.PI) / 180); // panel 1 swings to 82°, panel 2 folds back

	// Visual foreshortening of panels in elevation as they fold
	const foreshorten =
		layout === "bifold-left" ||
		layout === "bifold-right" ||
		layout === "bifold-center"
			? Math.max(0.22, Math.cos(bifoldAngle * 0.85))
			: Math.max(0.25, Math.abs(Math.cos(singleAngle * 0.72)));

	// Determine hinge positions for each panel edge
	// Wall hinges: left jamb (if layout uses left jamb), right jamb (if layout uses right jamb)
	const hasLeftWallHinge =
		layout === "single-left" ||
		layout === "center-pair" ||
		layout === "bifold-left" ||
		layout === "bifold-center";
	const hasRightWallHinge =
		layout === "single-right" ||
		layout === "center-pair" ||
		layout === "bifold-right" ||
		layout === "bifold-center";

	// Bifold hinge seams (between panel i and i+1)
	const bifoldSeams = new Set<number>();
	if (layout === "bifold-left" || layout === "bifold-right") {
		bifoldSeams.add(0);
	} else if (layout === "bifold-center") {
		bifoldSeams.add(0);
		bifoldSeams.add(2);
	}

	// Direction arrow label per panel
	function getPanelArrow(idx: number): string {
		if (layout === "single-left" || layout === "bifold-left") return "←";
		if (layout === "single-right" || layout === "bifold-right") return "→";
		if (layout === "center-pair") return idx === 0 ? "←" : "→";
		// bifold-center (4 panels)
		return idx < 2 ? "←" : "→";
	}

	// Top-down plan view geometry (wall sits at y = 310)
	const planWallY = 310;
	const planJambPx = Math.max(
		10,
		Math.min(22, (plan.jambClearance.minJambDepthSixteenths / 16) * 6.5),
	);
	const planLeftX = originX;
	const planRightX = originX + totalElevW;
	const planSegLen = totalElevW / displayPanels;

	// Build top-down panel segments [{x1, y1, x2, y2, isCenterEdge}]
	type PlanSeg = { x1: number; y1: number; x2: number; y2: number };
	const planSegments: PlanSeg[] = [];
	const planHinges: Array<{ x: number; y: number; kind: "wall" | "bifold" }> = [];

	if (layout === "single-left") {
		const x1 = planLeftX;
		const y1 = planWallY;
		const x2 = x1 + Math.cos(singleAngle) * planSegLen;
		const y2 = y1 + Math.sin(singleAngle) * planSegLen;
		planSegments.push({ x1, y1, x2, y2 });
		planHinges.push({ x: x1, y: y1, kind: "wall" });
	} else if (layout === "single-right") {
		const x1 = planRightX;
		const y1 = planWallY;
		const x2 = x1 - Math.cos(singleAngle) * planSegLen;
		const y2 = y1 + Math.sin(singleAngle) * planSegLen;
		planSegments.push({ x1, y1, x2, y2 });
		planHinges.push({ x: x1, y: y1, kind: "wall" });
	} else if (layout === "center-pair") {
		// Left panel swings around left jamb
		const lx2 = planLeftX + Math.cos(singleAngle) * planSegLen;
		const ly2 = planWallY + Math.sin(singleAngle) * planSegLen;
		planSegments.push({ x1: planLeftX, y1: planWallY, x2: lx2, y2: ly2 });
		planHinges.push({ x: planLeftX, y: planWallY, kind: "wall" });
		// Right panel swings around right jamb
		const rx2 = planRightX - Math.cos(singleAngle) * planSegLen;
		const ry2 = planWallY + Math.sin(singleAngle) * planSegLen;
		planSegments.push({ x1: planRightX, y1: planWallY, x2: rx2, y2: ry2 });
		planHinges.push({ x: planRightX, y: planWallY, kind: "wall" });
	} else if (layout === "bifold-left") {
		// Panel 1 swings forward around left jamb; Panel 2 folds back toward wall
		const jx = planLeftX + Math.cos(bifoldAngle) * planSegLen;
		const jy = planWallY + Math.sin(bifoldAngle) * planSegLen;
		const ex = jx + Math.cos(-bifoldAngle) * planSegLen;
		const ey = jy + Math.sin(-bifoldAngle) * planSegLen;
		planSegments.push({ x1: planLeftX, y1: planWallY, x2: jx, y2: jy });
		planSegments.push({ x1: jx, y1: jy, x2: ex, y2: ey });
		planHinges.push({ x: planLeftX, y: planWallY, kind: "wall" });
		planHinges.push({ x: jx, y: jy, kind: "bifold" });
	} else if (layout === "bifold-right") {
		const jx = planRightX - Math.cos(bifoldAngle) * planSegLen;
		const jy = planWallY + Math.sin(bifoldAngle) * planSegLen;
		const ex = jx - Math.cos(-bifoldAngle) * planSegLen;
		const ey = jy + Math.sin(-bifoldAngle) * planSegLen;
		planSegments.push({ x1: planRightX, y1: planWallY, x2: jx, y2: jy });
		planSegments.push({ x1: jx, y1: jy, x2: ex, y2: ey });
		planHinges.push({ x: planRightX, y: planWallY, kind: "wall" });
		planHinges.push({ x: jx, y: jy, kind: "bifold" });
	} else if (layout === "bifold-center") {
		// Left bifold pair
		const ljx = planLeftX + Math.cos(bifoldAngle) * planSegLen;
		const ljy = planWallY + Math.sin(bifoldAngle) * planSegLen;
		const lex = ljx + Math.cos(-bifoldAngle) * planSegLen;
		const ley = ljy + Math.sin(-bifoldAngle) * planSegLen;
		planSegments.push({ x1: planLeftX, y1: planWallY, x2: ljx, y2: ljy });
		planSegments.push({ x1: ljx, y1: ljy, x2: lex, y2: ley });
		planHinges.push({ x: planLeftX, y: planWallY, kind: "wall" });
		planHinges.push({ x: ljx, y: ljy, kind: "bifold" });

		// Right bifold pair
		const rjx = planRightX - Math.cos(bifoldAngle) * planSegLen;
		const rjy = planWallY + Math.sin(bifoldAngle) * planSegLen;
		const rex = rjx - Math.cos(-bifoldAngle) * planSegLen;
		const rey = rjy + Math.sin(-bifoldAngle) * planSegLen;
		planSegments.push({ x1: planRightX, y1: planWallY, x2: rjx, y2: rjy });
		planSegments.push({ x1: rjx, y1: rjy, x2: rex, y2: rey });
		planHinges.push({ x: planRightX, y: planWallY, kind: "wall" });
		planHinges.push({ x: rjx, y: rjy, kind: "bifold" });
	}

	const totalOpeningStr = formatSixteenths(
		plan.assembly.totalOpeningWidthSixteenths,
	);
	const heightStr = formatSixteenths(plan.input.heightSixteenths);

	return (
		<svg
			viewBox="0 0 560 415"
			className="w-full h-auto"
			role="img"
			aria-label={`Full front elevation and top-down folding plan for ${displayPanels} shutter ${displayPanels === 1 ? "panel" : "panels"} (${totalOpeningStr} total opening)`}
		>
			{/* Total opening width dimension line */}
			<line
				x1={originX}
				y1={16}
				x2={originX}
				y2={originY - 6}
				stroke={DIM_COLOR}
				strokeWidth={0.8}
			/>
			<line
				x1={originX + totalElevW}
				y1={16}
				x2={originX + totalElevW}
				y2={originY - 6}
				stroke={DIM_COLOR}
				strokeWidth={0.8}
			/>
			<line
				x1={originX}
				y1={22}
				x2={originX + totalElevW}
				y2={22}
				stroke={DIM_COLOR}
				strokeWidth={1}
			/>
			<rect
				x={280 - 92}
				y={12}
				width={184}
				height={16}
				fill="#ffffff"
			/>
			<text
				x={280}
				y={24}
				textAnchor="middle"
				fontSize={9.5}
				fontWeight={600}
				fill={DIM_COLOR}
			>
				Total opening: {totalOpeningStr}
			</text>

			{/* Height dimension line on left */}
			<line
				x1={originX - 24}
				y1={originY}
				x2={originX - 8}
				y2={originY}
				stroke={DIM_COLOR}
				strokeWidth={0.8}
			/>
			<line
				x1={originX - 24}
				y1={originY + pH}
				x2={originX - 8}
				y2={originY + pH}
				stroke={DIM_COLOR}
				strokeWidth={0.8}
			/>
			<line
				x1={originX - 18}
				y1={originY}
				x2={originX - 18}
				y2={originY + pH}
				stroke={DIM_COLOR}
				strokeWidth={1}
			/>
			<text
				x={originX - 24}
				y={originY + pH / 2}
				textAnchor="middle"
				fontSize={9}
				fontWeight={600}
				fill={DIM_COLOR}
				transform={`rotate(-90 ${originX - 24} ${originY + pH / 2})`}
			>
				{heightStr}
			</text>

			{/* Outer window casing / jamb frame */}
			<rect
				x={originX - 6}
				y={originY - 6}
				width={totalElevW + 12}
				height={pH + 12}
				fill="#f3f4f6"
				stroke="#9ca3af"
				strokeWidth={1.2}
			/>
			{/* Window glass backdrop behind folding panels */}
			<rect
				x={originX}
				y={originY}
				width={totalElevW}
				height={pH}
				fill="#e0f2fe"
				fillOpacity={0.45}
			/>

			{/* Render each shutter panel in front elevation */}
			{panelXs.map((px, idx) => {
				// Anchor foreshortening to the panel's hinged side
				const isRightGroup =
					layout === "single-right" ||
					layout === "bifold-right" ||
					(layout === "center-pair" && idx === 1) ||
					(layout === "bifold-center" && idx >= 2);

				const drawnW = pW * foreshorten;
				let drawX = originX + px;
				if (t > 0.01) {
					if (layout === "bifold-left") {
						drawX = originX + idx * drawnW + idx * 1.5;
					} else if (layout === "bifold-right") {
						const rightEdge = originX + totalElevW;
						const fromRight = displayPanels - 1 - idx;
						drawX = rightEdge - (fromRight + 1) * drawnW - fromRight * 1.5;
					} else if (layout === "bifold-center") {
						if (idx < 2) {
							drawX = originX + idx * drawnW + idx * 1.5;
						} else {
							const rightEdge = originX + totalElevW;
							const fromRight = displayPanels - 1 - idx;
							drawX = rightEdge - (fromRight + 1) * drawnW - fromRight * 1.5;
						}
					} else if (isRightGroup) {
						drawX = originX + px + (pW - drawnW);
					}
				}

				const innerStile = Math.min(stilePx * foreshorten, drawnW * 0.25);
				const innerX = drawX + innerStile;
				const innerW = Math.max(2, drawnW - 2 * innerStile);
				const innerH = Math.max(4, pH - topRailPx - botRailPx);
				const louverGapPx =
					plan.input.louverType === "movable"
						? Math.max(0.5, (1 / 32) * scale * foreshorten)
						: 0;
				const firstCy = louverCentersY[0] ?? originY + topRailPx;
				const lastCy =
					louverCentersY[louverCentersY.length - 1] ??
					originY + pH - botRailPx;
				const armX = drawX + drawnW / 2;
				const rodW = Math.max(2.5, scale * 0.36 * foreshorten);

				return (
					<g key={idx}>
						{/* Opening backdrop behind louvers (lighter when tilted open) */}
						<rect
							x={innerX}
							y={originY + topRailPx}
							width={innerW}
							height={innerH}
							fill={openingFill}
						/>

						{/* Louvers with true tilt projection */}
						{louverCentersY.map((cy, lIdx) => (
							<g key={lIdx}>
								<rect
									x={innerX + louverGapPx}
									y={cy - slatHalfPx}
									width={Math.max(1, innerW - louverGapPx * 2)}
									height={slatHalfPx * 2}
									fill={slatFill}
									stroke={WOOD_STROKE}
									strokeWidth={0.55}
								/>
								<line
									x1={innerX + louverGapPx + 0.5}
									y1={cy}
									x2={innerX + innerW - louverGapPx - 0.5}
									y2={cy}
									stroke="#b59469"
									strokeWidth={0.35}
									strokeDasharray={
										plan.input.louverType === "movable" ? "none" : "2 2"
									}
								/>
							</g>
						))}

						{/* Hidden rear control arm (dashed stainless bar behind right edge of louvers) */}
						{plan.effectiveControlArm === "hidden" &&
							louverCentersY.length > 0 && (
								<line
									x1={innerX + innerW - Math.max(3, innerW * 0.08)}
									y1={firstCy}
									x2={innerX + innerW - Math.max(3, innerW * 0.08)}
									y2={lastCy}
									stroke="#64748b"
									strokeWidth={Math.max(1.2, 2 * foreshorten)}
									strokeDasharray="3 2"
								/>
							)}

						{/* Front wood control arm (centered tilt rod shifting with tilt) */}
						{plan.effectiveControlArm === "front" &&
							louverCentersY.length > 0 && (
								<rect
									x={armX - rodW / 2}
									y={firstCy - slatHalfPx * 0.4 + frontRodShiftPx}
									width={rodW}
									height={Math.max(3, lastCy - firstCy + slatHalfPx * 0.8)}
									fill="#d8b989"
									stroke="#785a32"
									strokeWidth={0.7}
								/>
							)}

						{/* Frame: Top & bottom rails (drawn over louvers/rod so ends tuck cleanly) */}
						<rect
							x={innerX}
							y={originY}
							width={innerW}
							height={topRailPx}
							fill="#e6cca3"
							stroke="#6f5230"
							strokeWidth={0.95}
						/>
						<rect
							x={innerX}
							y={originY + pH - botRailPx}
							width={innerW}
							height={botRailPx}
							fill="#e6cca3"
							stroke="#6f5230"
							strokeWidth={0.95}
						/>
						{/* Frame: Left & right stiles */}
						<rect
							x={drawX}
							y={originY}
							width={innerStile}
							height={pH}
							fill={WOOD_FILL}
							stroke="#6f5230"
							strokeWidth={0.95}
						/>
						<rect
							x={drawX + drawnW - innerStile}
							y={originY}
							width={innerStile}
							height={pH}
							fill={WOOD_FILL}
							stroke="#6f5230"
							strokeWidth={0.95}
						/>

						{/* Subtle panel fold direction indicator */}
						<text
							x={drawX + drawnW / 2}
							y={originY + topRailPx / 2 + 3}
							textAnchor="middle"
							fontSize={8.5}
							fontWeight={700}
							fill="#5c4324"
						>
							{getPanelArrow(idx)}
						</text>
					</g>
				);
			})}

			{/* Middle rail advisory dashed band when H > 48" */}
			{plan.middleRailRecommended && (
				<g>
					<line
						x1={originX - 8}
						y1={originY + pH / 2}
						x2={originX + totalElevW + 8}
						y2={originY + pH / 2}
						stroke="#f4c100"
						strokeWidth={2}
						strokeDasharray="5 3"
					/>
					<text
						x={originX + totalElevW + 12}
						y={originY + pH / 2 + 3}
						textAnchor="start"
						fontSize={8}
						fontWeight={600}
						fill="#92400e"
					>
						Mid rail
					</text>
				</g>
			)}

			{/* Wall hinge knuckles */}
			{hasLeftWallHinge && (
				<>
					<rect x={originX - 3} y={originY + pH * 0.16} width={5} height={11} rx={1} fill={HINGE_FILL} stroke={HINGE_STROKE} strokeWidth={0.7} />
					<rect x={originX - 3} y={originY + pH * 0.78} width={5} height={11} rx={1} fill={HINGE_FILL} stroke={HINGE_STROKE} strokeWidth={0.7} />
				</>
			)}
			{hasRightWallHinge && (
				<>
					<rect x={originX + totalElevW - 2} y={originY + pH * 0.16} width={5} height={11} rx={1} fill={HINGE_FILL} stroke={HINGE_STROKE} strokeWidth={0.7} />
					<rect x={originX + totalElevW - 2} y={originY + pH * 0.78} width={5} height={11} rx={1} fill={HINGE_FILL} stroke={HINGE_STROKE} strokeWidth={0.7} />
				</>
			)}

			{/* Bifold panel-to-panel hinge knuckles (when closed/mostly closed) */}
			{t < 0.05 &&
				Array.from(bifoldSeams).map((seamIdx) => {
					const sx = originX + panelXs[seamIdx] + pW;
					return (
						<g key={seamIdx}>
							<rect x={sx - 1} y={originY + pH * 0.16} width={5} height={11} rx={1} fill={DIM_COLOR} stroke="#0369a1" strokeWidth={0.7} />
							<rect x={sx - 1} y={originY + pH * 0.78} width={5} height={11} rx={1} fill={DIM_COLOR} stroke="#0369a1" strokeWidth={0.7} />
						</g>
					);
				})}

			{/* Center-meeting rabbet highlight line */}
			{isCenterMeeting && t < 0.05 && (
				<g>
					<line
						x1={originX + totalElevW / 2}
						y1={originY}
						x2={originX + totalElevW / 2}
						y2={originY + pH}
						stroke={hasRabbet ? "#69c300" : "#f4c100"}
						strokeWidth={hasRabbet ? 2.5 : 1.5}
						strokeDasharray={hasRabbet ? undefined : "4 3"}
					/>
					<text
						x={originX + totalElevW / 2}
						y={originY + pH + 17}
						textAnchor="middle"
						fontSize={8.5}
						fontWeight={600}
						fill={hasRabbet ? "#3b6e00" : "#92400e"}
					>
						{hasRabbet
							? '3/8" overlapping center rabbet (light-tight)'
							: '1/8" center butt gap (enable rabbet to block light)'}
					</text>
				</g>
			)}

			{/* Divider label for Top-Down Folding Plan */}
			<line
				x1={32}
				y1={270}
				x2={528}
				y2={270}
				stroke="#e5e7eb"
				strokeWidth={1}
			/>
			<text
				x={280}
				y={285}
				textAnchor="middle"
				fontSize={10}
				fontWeight={600}
				fill="#374151"
			>
				Top-down folding plan (looking down into room)
			</text>

			{/* Wall jambs on left & right of opening (depth = required jamb depth) */}
			<rect
				x={36}
				y={planWallY - planJambPx}
				width={Math.max(12, planLeftX - 36)}
				height={planJambPx + 4}
				fill="#e5e7eb"
				stroke="#9ca3af"
				strokeWidth={1}
			/>
			<rect
				x={planRightX}
				y={planWallY - planJambPx}
				width={Math.max(12, 524 - planRightX)}
				height={planJambPx + 4}
				fill="#e5e7eb"
				stroke="#9ca3af"
				strokeWidth={1}
			/>
			{/* Window glass / rear clearance plane */}
			<rect
				x={planLeftX}
				y={planWallY - planJambPx}
				width={totalElevW}
				height={3}
				fill="#bae6fd"
			/>
			<line
				x1={planLeftX}
				y1={planWallY - planJambPx}
				x2={planRightX}
				y2={planWallY - planJambPx}
				stroke="#0284c7"
				strokeWidth={1}
				strokeDasharray="4 2"
			/>
			<text
				x={280}
				y={planWallY - planJambPx - 3}
				textAnchor="middle"
				fontSize={8}
				fontWeight={600}
				fill="#0369a1"
			>
				Min jamb depth: {formatSixteenths(plan.jambClearance.minJambDepthSixteenths)} (for {formatSixteenths(plan.louverWidthSixteenths)} louvers)
			</text>

			{/* Swing clearance arcs */}
			{(layout === "single-left" || layout === "center-pair") && (
				<path
					d={`M ${planLeftX + planSegLen} ${planWallY} A ${planSegLen} ${planSegLen} 0 0 1 ${planLeftX + Math.cos((125 * Math.PI) / 180) * planSegLen} ${planWallY + Math.sin((125 * Math.PI) / 180) * planSegLen}`}
					fill="none"
					stroke={DIM_COLOR}
					strokeOpacity={0.35}
					strokeWidth={1}
					strokeDasharray="3 3"
				/>
			)}
			{(layout === "single-right" || layout === "center-pair") && (
				<path
					d={`M ${planRightX - planSegLen} ${planWallY} A ${planSegLen} ${planSegLen} 0 0 0 ${planRightX - Math.cos((125 * Math.PI) / 180) * planSegLen} ${planWallY + Math.sin((125 * Math.PI) / 180) * planSegLen}`}
					fill="none"
					stroke={DIM_COLOR}
					strokeOpacity={0.35}
					strokeWidth={1}
					strokeDasharray="3 3"
				/>
			)}

			{/* Top-down shutter panels */}
			{planSegments.map((seg, i) => (
				<line
					key={i}
					x1={seg.x1}
					y1={seg.y1}
					x2={seg.x2}
					y2={seg.y2}
					stroke={WOOD_STROKE}
					strokeWidth={6}
					strokeLinecap="butt"
				/>
			))}
			{planSegments.map((seg, i) => (
				<line
					key={`fill-${i}`}
					x1={seg.x1}
					y1={seg.y1}
					x2={seg.x2}
					y2={seg.y2}
					stroke={WOOD_FILL}
					strokeWidth={3.6}
					strokeLinecap="butt"
				/>
			))}

			{/* Top-down hinge dots */}
			{planHinges.map((h, i) => (
				<circle
					key={i}
					cx={h.x}
					cy={h.y}
					r={3.5}
					fill={h.kind === "bifold" ? DIM_COLOR : HINGE_FILL}
					stroke="#ffffff"
					strokeWidth={1}
				/>
			))}

			{/* Legend at bottom */}
			<text
				x={280}
				y={404}
				textAnchor="middle"
				fontSize={8.5}
				fill={MUTED_COLOR}
			>
				{plan.input.panelCount > displayPanels
					? `Showing 1 window (${displayPanels} panels); cut list & lumber cover all ${plan.input.panelCount} panels · Gray dots = wall hinges, blue dots = bifold hinges`
					: `${displayPanels} ${displayPanels === 1 ? "panel" : "panels"} × ${formatSixteenths(plan.input.widthSixteenths)} each · Gray dots = wall hinges, blue dots = bifold hinges`}
			</text>
		</svg>
	);
}
