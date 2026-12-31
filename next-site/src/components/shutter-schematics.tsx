"use client";

import type { ReactNode } from "react";
import { formatSixteenths, type ShutterPlan } from "@/lib/shutter-calc";

const WOOD_FILL = "#f2dfbf";
const WOOD_FILL_DARK = "#e8cfa6";
const WOOD_STROKE = "#8d6b3f";
const DIM_COLOR = "#0091ea";
const MUTED_COLOR = "#6b7280";
const METAL_FILL = "#cbd5e1";
const METAL_STROKE = "#475569";

interface ShutterSchematicsProps {
	plan: ShutterPlan;
	rabbetTip?: ReactNode;
	beadTip?: ReactNode;
}

function RailRabbetDetailSvg({ plan }: { plan: ShutterPlan }) {
	const isMovable = plan.input.louverType === "movable";
	const isHidden = plan.effectiveControlArm === "hidden";
	const topFull = formatSixteenths(plan.topRailWidthSixteenths);
	const topFace = formatSixteenths(Math.max(8, plan.topRailWidthSixteenths - 5));
	const botFull = formatSixteenths(plan.bottomRailWidthSixteenths);
	const botFace = formatSixteenths(
		Math.max(8, plan.bottomRailWidthSixteenths - 5),
	);

	return (
		<svg
			viewBox="0 0 560 270"
			className="w-full h-auto"
			role="img"
			aria-label={`Top rail (${topFull}) and bottom rail (${botFull}) cross-section rabbet details`}
		>
			{/* TOP RAIL CALLOUT (Left) */}
			<g transform="translate(0, 0)">
				<text
					x={140}
					y={18}
					textAnchor="middle"
					fontSize={12}
					fontWeight={600}
					fill="#1f2937"
				>
					Top rail cross-section
				</text>
				<circle
					cx={140}
					cy={142}
					r={104}
					fill="#faf8f3"
					stroke="#d6cfc2"
					strokeWidth={1.2}
				/>

				{/* Stile behind top rail (visible inside the front rabbet cutout) */}
				<rect
					x={123}
					y={128}
					width={34}
					height={94}
					fill={WOOD_FILL_DARK}
					fillOpacity={0.65}
					stroke={WOOD_STROKE}
					strokeWidth={1}
				/>
				<line x1={127} y1={128} x2={127} y2={222} stroke={WOOD_STROKE} strokeOpacity={0.45} strokeWidth={0.8} />
				<line x1={153} y1={128} x2={153} y2={222} stroke={WOOD_STROKE} strokeOpacity={0.45} strokeWidth={0.8} />

				{/* Top rail wood block (1-1/16" thick = 34px wide; rabbet on FRONT/left face) */}
				{isMovable ? (
					<path
						d="M 123 64 L 157 64 L 157 150 L 140 150 L 140 128 L 123 128 Z"
						fill={WOOD_FILL}
						stroke={WOOD_STROKE}
						strokeWidth={1.4}
					/>
				) : (
					<rect
						x={123}
						y={64}
						width={34}
						height={86}
						fill={WOOD_FILL}
						stroke={WOOD_STROKE}
						strokeWidth={1.4}
					/>
				)}

				{/* Top louver profile */}
				<g
					transform={
						isMovable
							? "translate(140, 178)"
							: "translate(140, 178) rotate(32)"
					}
				>
					<rect
						x={-44}
						y={-7}
						width={88}
						height={14}
						rx={7}
						fill={WOOD_FILL}
						stroke={WOOD_STROKE}
						strokeWidth={1.3}
					/>
					<circle
						cx={0}
						cy={0}
						r={3}
						fill="#ffffff"
						stroke={WOOD_STROKE}
						strokeWidth={1.1}
					/>
					{isMovable && isHidden && (
						<path
							d="M 35 0 L 49 0 L 49 40 L 43 40 L 43 6 L 35 6 Z"
							fill={METAL_FILL}
							stroke={METAL_STROKE}
							strokeWidth={1}
						/>
					)}
				</g>

				{/* Front arrow */}
				<line
					x1={109}
					y1={76}
					x2={120}
					y2={76}
					stroke="#374151"
					strokeWidth={1.1}
				/>
				<polygon points="120,76 115,73.5 115,78.5" fill="#374151" />
				<text
					x={107}
					y={79}
					textAnchor="end"
					fontSize={8.5}
					fill="#374151"
				>
					Front
				</text>

				{/* Frame thickness callout at top */}
				<line
					x1={123}
					y1={56}
					x2={123}
					y2={42}
					stroke={DIM_COLOR}
					strokeWidth={0.9}
				/>
				<line
					x1={157}
					y1={56}
					x2={157}
					y2={42}
					stroke={DIM_COLOR}
					strokeWidth={0.9}
				/>
				<line
					x1={123}
					y1={48}
					x2={157}
					y2={48}
					stroke={DIM_COLOR}
					strokeWidth={1}
				/>
				<text
					x={140}
					y={39}
					textAnchor="middle"
					fontSize={9}
					fontWeight={600}
					fill={DIM_COLOR}
				>
					1-1/16&quot; (1&quot; min.)
				</text>

				{/* Rabbeted front face + 5/16" rabbet callouts (LEFT / front side) */}
				{isMovable ? (
					<>
						<line
							x1={76}
							y1={64}
							x2={119}
							y2={64}
							stroke={DIM_COLOR}
							strokeWidth={0.8}
						/>
						<line
							x1={76}
							y1={128}
							x2={119}
							y2={128}
							stroke={DIM_COLOR}
							strokeWidth={0.8}
						/>
						<line
							x1={82}
							y1={64}
							x2={82}
							y2={128}
							stroke={DIM_COLOR}
							strokeWidth={1}
						/>
						<text
							x={77}
							y={104}
							textAnchor="end"
							fontSize={9.5}
							fontWeight={600}
							fill={DIM_COLOR}
						>
							{topFace}
						</text>

						<line
							x1={76}
							y1={150}
							x2={136}
							y2={150}
							stroke={DIM_COLOR}
							strokeWidth={0.8}
						/>
						<line
							x1={82}
							y1={128}
							x2={82}
							y2={150}
							stroke={DIM_COLOR}
							strokeWidth={1}
						/>
						<text
							x={77}
							y={142}
							textAnchor="end"
							fontSize={9}
							fontWeight={600}
							fill="#374151"
						>
							5/16&quot;
						</text>
						<text
							x={77}
							y={152}
							textAnchor="end"
							fontSize={8.5}
							fill="#374151"
						>
							rabbet
						</text>
					</>
				) : (
					<text
						x={84}
						y={110}
						textAnchor="end"
						fontSize={9}
						fill={MUTED_COLOR}
					>
						No rabbet
					</text>
				)}

				{/* Full width dimension (RIGHT / rear side) */}
				<line
					x1={161}
					y1={64}
					x2={188}
					y2={64}
					stroke={DIM_COLOR}
					strokeWidth={0.8}
				/>
				<line
					x1={161}
					y1={150}
					x2={188}
					y2={150}
					stroke={DIM_COLOR}
					strokeWidth={0.8}
				/>
				<line
					x1={182}
					y1={64}
					x2={182}
					y2={150}
					stroke={DIM_COLOR}
					strokeWidth={1}
				/>
				<text
					x={190}
					y={104}
					textAnchor="start"
					fontSize={9.5}
					fontWeight={600}
					fill={DIM_COLOR}
				>
					{topFull}
				</text>
				<text
					x={190}
					y={115}
					textAnchor="start"
					fontSize={8.5}
					fill={MUTED_COLOR}
				>
					full width
				</text>
			</g>

			{/* BOTTOM RAIL CALLOUT (Right) */}
			<g transform="translate(280, 0)">
				<text
					x={140}
					y={18}
					textAnchor="middle"
					fontSize={12}
					fontWeight={600}
					fill="#1f2937"
				>
					Bottom rail cross-section
				</text>
				<circle
					cx={140}
					cy={142}
					r={104}
					fill="#faf8f3"
					stroke="#d6cfc2"
					strokeWidth={1.2}
				/>

				{/* Stile behind bottom rail (visible inside the rear rabbet cutout) */}
				<rect
					x={123}
					y={62}
					width={34}
					height={94}
					fill={WOOD_FILL_DARK}
					fillOpacity={0.65}
					stroke={WOOD_STROKE}
					strokeWidth={1}
				/>
				<line x1={127} y1={62} x2={127} y2={156} stroke={WOOD_STROKE} strokeOpacity={0.45} strokeWidth={0.8} />
				<line x1={153} y1={62} x2={153} y2={156} stroke={WOOD_STROKE} strokeOpacity={0.45} strokeWidth={0.8} />

				{/* Bottom louver profile */}
				<g
					transform={
						isMovable
							? "translate(140, 102)"
							: "translate(140, 102) rotate(32)"
					}
				>
					<rect
						x={-44}
						y={-7}
						width={88}
						height={14}
						rx={7}
						fill={WOOD_FILL}
						stroke={WOOD_STROKE}
						strokeWidth={1.3}
					/>
					<circle
						cx={0}
						cy={0}
						r={3}
						fill="#ffffff"
						stroke={WOOD_STROKE}
						strokeWidth={1.1}
					/>
					{isMovable && isHidden && (
						<path
							d="M 35 0 L 49 0 L 49 -36 L 43 -36 L 43 -6 L 35 -6 Z"
							fill={METAL_FILL}
							stroke={METAL_STROKE}
							strokeWidth={1}
						/>
					)}
				</g>

				{/* Bottom rail wood block (rabbet on REAR/right face) */}
				{isMovable ? (
					<path
						d="M 123 134 L 140 134 L 140 156 L 157 156 L 157 224 L 123 224 Z"
						fill={WOOD_FILL}
						stroke={WOOD_STROKE}
						strokeWidth={1.4}
					/>
				) : (
					<rect
						x={123}
						y={134}
						width={34}
						height={90}
						fill={WOOD_FILL}
						stroke={WOOD_STROKE}
						strokeWidth={1.4}
					/>
				)}

				{/* Front arrow */}
				<line
					x1={109}
					y1={208}
					x2={120}
					y2={208}
					stroke="#374151"
					strokeWidth={1.1}
				/>
				<polygon points="120,208 115,205.5 115,210.5" fill="#374151" />
				<text
					x={107}
					y={211}
					textAnchor="end"
					fontSize={8.5}
					fill="#374151"
				>
					Front
				</text>

				{/* Full width dimension (LEFT / front side) */}
				<line
					x1={78}
					y1={134}
					x2={119}
					y2={134}
					stroke={DIM_COLOR}
					strokeWidth={0.8}
				/>
				<line
					x1={78}
					y1={224}
					x2={119}
					y2={224}
					stroke={DIM_COLOR}
					strokeWidth={0.8}
				/>
				<line
					x1={84}
					y1={134}
					x2={84}
					y2={224}
					stroke={DIM_COLOR}
					strokeWidth={1}
				/>
				<text
					x={78}
					y={174}
					textAnchor="end"
					fontSize={9.5}
					fontWeight={600}
					fill={DIM_COLOR}
				>
					{botFull}
				</text>
				<text
					x={78}
					y={185}
					textAnchor="end"
					fontSize={8.5}
					fill={MUTED_COLOR}
				>
					full width
				</text>

				{/* Rabbet + reduced rear face callouts (RIGHT / rear side) */}
				{isMovable ? (
					<>
						<line
							x1={144}
							y1={134}
							x2={192}
							y2={134}
							stroke={DIM_COLOR}
							strokeWidth={0.8}
						/>
						<line
							x1={161}
							y1={156}
							x2={192}
							y2={156}
							stroke={DIM_COLOR}
							strokeWidth={0.8}
						/>
						<line
							x1={186}
							y1={134}
							x2={186}
							y2={156}
							stroke={DIM_COLOR}
							strokeWidth={1}
						/>
						<text
							x={193}
							y={143}
							textAnchor="start"
							fontSize={9}
							fontWeight={600}
							fill="#374151"
						>
							5/16&quot;
						</text>
						<text
							x={193}
							y={153}
							textAnchor="start"
							fontSize={8.5}
							fill="#374151"
						>
							rabbet
						</text>

						<line
							x1={161}
							y1={224}
							x2={192}
							y2={224}
							stroke={DIM_COLOR}
							strokeWidth={0.8}
						/>
						<line
							x1={186}
							y1={156}
							x2={186}
							y2={224}
							stroke={DIM_COLOR}
							strokeWidth={1}
						/>
						<text
							x={193}
							y={192}
							textAnchor="start"
							fontSize={9.5}
							fontWeight={600}
							fill={DIM_COLOR}
						>
							{botFace}
						</text>
					</>
				) : (
					<text
						x={190}
						y={180}
						textAnchor="start"
						fontSize={9}
						fill={MUTED_COLOR}
					>
						No rabbet
					</text>
				)}
			</g>
		</svg>
	);
}

function LouverProfileDetailSvg({ plan }: { plan: ShutterPlan }) {
	const thickStr = formatSixteenths(plan.louverThicknessSixteenths);
	const widthStr = formatSixteenths(plan.louverWidthSixteenths);
	const lenStr = formatSixteenths(plan.louverLengthSixteenths);
	const flatStr =
		plan.input.louverSize === 1.25
			? '1/2"'
			: plan.input.louverSize === 2.5
				? '1"'
				: '2"';
	const isHidden = plan.effectiveControlArm === "hidden";
	const isFixedMortised =
		plan.input.louverType === "fixed" && plan.input.louverSize === 1.25;
	const isFixedPinned =
		plan.input.louverType === "fixed" && plan.input.louverSize !== 1.25;

	return (
		<svg
			viewBox="0 0 560 190"
			className="w-full h-auto"
			role="img"
			aria-label={`Louver profile (${thickStr} thick by ${widthStr} wide) and length (${lenStr}) detail`}
		>
			{/* Left: End profile cross-section */}
			<g transform="translate(10, 12)">
				{/* Thickness dim */}
				<line x1={62} y1={24} x2={62} y2={38} stroke={DIM_COLOR} strokeWidth={0.9} />
				<line x1={80} y1={24} x2={80} y2={38} stroke={DIM_COLOR} strokeWidth={0.9} />
				<line x1={62} y1={30} x2={80} y2={30} stroke={DIM_COLOR} strokeWidth={1} />
				<text
					x={71}
					y={20}
					textAnchor="middle"
					fontSize={9.5}
					fontWeight={600}
					fill={DIM_COLOR}
				>
					{thickStr}
				</text>

				{/* Elliptical louver end */}
				<rect
					x={62}
					y={42}
					width={18}
					height={96}
					rx={9}
					fill={WOOD_FILL}
					stroke={WOOD_STROKE}
					strokeWidth={1.4}
				/>
				{/* Center flat marks */}
				<line
					x1={26}
					y1={72}
					x2={60}
					y2={72}
					stroke={DIM_COLOR}
					strokeWidth={0.8}
				/>
				<line
					x1={26}
					y1={108}
					x2={60}
					y2={108}
					stroke={DIM_COLOR}
					strokeWidth={0.8}
				/>
				<line
					x1={32}
					y1={72}
					x2={32}
					y2={108}
					stroke={DIM_COLOR}
					strokeWidth={1}
				/>
				<text
					x={25}
					y={88}
					textAnchor="end"
					fontSize={9.5}
					fontWeight={600}
					fill={DIM_COLOR}
				>
					{flatStr}
				</text>
				<text
					x={25}
					y={99}
					textAnchor="end"
					fontSize={8.5}
					fill={MUTED_COLOR}
				>
					flat
				</text>

				{/* Pin hole(s) on end */}
				{isFixedPinned ? (
					<>
						<circle cx={71} cy={76} r={3} fill="#fff" stroke={WOOD_STROKE} strokeWidth={1.1} />
						<circle cx={71} cy={104} r={3} fill="#fff" stroke={WOOD_STROKE} strokeWidth={1.1} />
					</>
				) : !isFixedMortised ? (
					<circle cx={71} cy={90} r={3.5} fill="#fff" stroke={WOOD_STROKE} strokeWidth={1.2} />
				) : null}

				{/* Rear hidden nail hole */}
				{isHidden && (
					<circle cx={71} cy={54} r={1.8} fill="#1f2937" />
				)}

				<text
					x={71}
					y={158}
					textAnchor="middle"
					fontSize={10}
					fontWeight={600}
					fill="#1f2937"
				>
					Louver profile
				</text>
			</g>

			{/* Right: Broken-length louver face elevation */}
			<g transform="translate(155, 12)">
				{/* Length dimension at top */}
				<line x1={26} y1={14} x2={26} y2={38} stroke={DIM_COLOR} strokeWidth={0.9} />
				<line x1={336} y1={14} x2={336} y2={38} stroke={DIM_COLOR} strokeWidth={0.9} />
				<line x1={26} y1={22} x2={336} y2={22} stroke={DIM_COLOR} strokeWidth={1} />
				<rect x={142} y={12} width={80} height={18} fill="#ffffff" />
				<text
					x={182}
					y={25}
					textAnchor="middle"
					fontSize={10.5}
					fontWeight={600}
					fill={DIM_COLOR}
				>
					{lenStr}
				</text>

				{/* Left half of broken louver */}
				<path
					d="M 26 42 L 176 42 L 168 74 L 182 106 L 174 138 L 26 138 Z"
					fill={WOOD_FILL}
					stroke={WOOD_STROKE}
					strokeWidth={1.4}
				/>
				{/* Right half of broken louver */}
				<path
					d="M 190 42 L 336 42 L 336 138 L 188 138 L 196 106 L 182 74 Z"
					fill={WOOD_FILL}
					stroke={WOOD_STROKE}
					strokeWidth={1.4}
				/>

				{/* Center flat shading lines */}
				<line x1={26} y1={72} x2={169} y2={72} stroke={WOOD_STROKE} strokeWidth={0.6} strokeOpacity={0.5} />
				<line x1={26} y1={108} x2={181} y2={108} stroke={WOOD_STROKE} strokeWidth={0.6} strokeOpacity={0.5} />
				<line x1={183} y1={72} x2={336} y2={72} stroke={WOOD_STROKE} strokeWidth={0.6} strokeOpacity={0.5} />
				<line x1={195} y1={108} x2={336} y2={108} stroke={WOOD_STROKE} strokeWidth={0.6} strokeOpacity={0.5} />

				{/* Hidden control arm rear-edge nail offset (7/16" from edge, 3/32" from end) */}
				{isHidden && (
					<>
						<rect
							x={26}
							y={42}
							width={10}
							height={18}
							fill={DIM_COLOR}
							fillOpacity={0.18}
							stroke={DIM_COLOR}
							strokeWidth={0.9}
						/>
						<line x1={6} y1={42} x2={24} y2={42} stroke={DIM_COLOR} strokeWidth={0.8} />
						<line x1={6} y1={60} x2={24} y2={60} stroke={DIM_COLOR} strokeWidth={0.8} />
						<line x1={12} y1={42} x2={12} y2={60} stroke={DIM_COLOR} strokeWidth={1} />
						<text x={5} y={55} textAnchor="end" fontSize={8.5} fontWeight={600} fill={DIM_COLOR}>
							7/16&quot;
						</text>
						<text x={42} y={55} textAnchor="start" fontSize={8.5} fill="#374151">
							3/32&quot; nail notch
						</text>
					</>
				)}

				{/* Width dimension on right */}
				<line x1={340} y1={42} x2={364} y2={42} stroke={DIM_COLOR} strokeWidth={0.8} />
				<line x1={340} y1={138} x2={364} y2={138} stroke={DIM_COLOR} strokeWidth={0.8} />
				<line x1={356} y1={42} x2={356} y2={138} stroke={DIM_COLOR} strokeWidth={1} />
				<text
					x={362}
					y={94}
					textAnchor="start"
					fontSize={10}
					fontWeight={600}
					fill={DIM_COLOR}
				>
					{widthStr}
				</text>

				{/* Caption note */}
				<text
					x={182}
					y={158}
					textAnchor="middle"
					fontSize={9.5}
					fill={MUTED_COLOR}
				>
					{isHidden
						? 'Hidden arm nail: 7/16" from rear edge, 3/32" from end'
						: isFixedMortised
							? '1-1/4" fixed louver: fits 5/16" routed mortise each end'
							: isFixedPinned
								? "Fixed louver: 2 locking pins per end"
								: "Front control arm: center staple on front louver edge"}
				</text>
			</g>
		</svg>
	);
}

function JoineryAndJigDetailSvg({ plan }: { plan: ShutterPlan }) {
	const topRailStr = formatSixteenths(plan.topRailWidthSixteenths);
	const firstPinStr =
		plan.topPinOffsetSixteenths !== null
			? formatSixteenths(plan.topPinOffsetSixteenths)
			: "Mortise slot";
	const pitchStr = formatSixteenths(plan.louverPitchSixteenths);

	return (
		<svg
			viewBox="0 0 560 250"
			className="w-full h-auto"
			role="img"
			aria-label={`Stile-to-rail bead detail and stile jig alignment (${topRailStr} top rail, ${firstPinStr} first pin)`}
		>
			{/* Left: Stile-to-Rail Top View (Bead & Chamfer) */}
			<g transform="translate(10, 12)">
				<text
					x={125}
					y={16}
					textAnchor="middle"
					fontSize={11.5}
					fontWeight={600}
					fill="#1f2937"
				>
					Stile-to-rail top view
				</text>

				{/* Thickness dimension on left */}
				<line x1={38} y1={72} x2={58} y2={72} stroke={DIM_COLOR} strokeWidth={0.8} />
				<line x1={38} y1={116} x2={58} y2={116} stroke={DIM_COLOR} strokeWidth={0.8} />
				<line x1={46} y1={72} x2={46} y2={116} stroke={DIM_COLOR} strokeWidth={1} />
				<text x={38} y={92} textAnchor="end" fontSize={9.5} fontWeight={600} fill={DIM_COLOR}>
					1-1/16&quot;
				</text>
				<text x={38} y={103} textAnchor="end" fontSize={8.5} fill={MUTED_COLOR}>
					(1&quot; min.)
				</text>

				{/* Stile with routed V-quirk + rounded bead detail (#43503) on front and rear faces */}
				<path
					d="M 62 72 L 130 72 L 134 76 C 138 70 146 70 149 75 L 149 113 C 146 118 138 118 134 112 L 130 116 L 62 116 Z"
					fill={WOOD_FILL}
					stroke={WOOD_STROKE}
					strokeWidth={1.4}
				/>
				<text x={98} y={98} textAnchor="middle" fontSize={10} fontWeight={600} fill="#5c4324">
					Stile
				</text>

				{/* Rail with 45° chamfer corners meeting the stile's flat butt joint */}
				<path
					d="M 153 72 L 228 72 L 222 94 L 230 116 L 153 116 L 149 112 L 149 76 Z"
					fill={WOOD_FILL_DARK}
					stroke={WOOD_STROKE}
					strokeWidth={1.4}
				/>
				<text x={188} y={98} textAnchor="middle" fontSize={10} fontWeight={600} fill="#5c4324">
					Rail
				</text>

				{/* Hidden dowel or integral tenon indicator */}
				{plan.assembly.joinery === "mortise-tenon" ? (
					<path
						d="M 149 87 L 116 87 L 116 101 L 149 101"
						fill={WOOD_FILL_DARK}
						fillOpacity={0.5}
						stroke="#4b5563"
						strokeWidth={1.1}
						strokeDasharray="3 2"
					/>
				) : (
					<rect
						x={124}
						y={89}
						width={50}
						height={10}
						rx={2}
						fill="none"
						stroke="#6b7280"
						strokeWidth={1}
						strokeDasharray="3 2"
					/>
				)}

				{/* Chamfer callout */}
				<line x1={151} y1={73} x2={132} y2={48} stroke="#374151" strokeWidth={0.9} />
				<text x={128} y={46} textAnchor="end" fontSize={9} fill="#374151">
					Chamfer
				</text>

				{/* Bead detail callout */}
				<line x1={141} y1={117} x2={122} y2={144} stroke="#374151" strokeWidth={0.9} />
				<text x={118} y={148} textAnchor="end" fontSize={9} fill="#374151">
					Bead detail (#43503)
				</text>

				{/* Joinery note */}
				{plan.assembly.joinery === "mortise-tenon" ? (
					<>
						<text x={135} y={178} textAnchor="middle" fontSize={9} fill={DIM_COLOR} fontWeight={600}>
							Mortise &amp; tenon active: +{formatSixteenths(plan.assembly.tenonLengthSixteenths)} tenon per end
						</text>
						<text x={135} y={192} textAnchor="middle" fontSize={9} fill={MUTED_COLOR}>
							Rails cut to {formatSixteenths(plan.railLengthSixteenths)} ({formatSixteenths(plan.assembly.railShoulderLengthSixteenths)} shoulder-to-shoulder).
						</text>
					</>
				) : (
					<>
						<text x={135} y={178} textAnchor="middle" fontSize={9} fill={MUTED_COLOR}>
							Dowel or loose-tenon joinery selected.
						</text>
						<text x={135} y={192} textAnchor="middle" fontSize={9} fill={MUTED_COLOR}>
							Switch to Mortise &amp; tenon above to add tenon length to rails.
						</text>
					</>
				)}
			</g>

			{/* Right: Stile Jig Alignment Detail */}
			<g transform="translate(290, 12)">
				<text
					x={130}
					y={16}
					textAnchor="middle"
					fontSize={11.5}
					fontWeight={600}
					fill="#1f2937"
				>
					Stile jig alignment detail
				</text>

				<circle
					cx={130}
					cy={130}
					r={98}
					fill="#faf8f3"
					stroke="#d6cfc2"
					strokeWidth={1.2}
				/>

				{/* Stile inside circle */}
				<rect
					x={72}
					y={54}
					width={26}
					height={152}
					fill={WOOD_FILL}
					stroke={WOOD_STROKE}
					strokeWidth={1.3}
				/>
				{/* Top rail reference on left of stile */}
				<rect
					x={42}
					y={54}
					width={30}
					height={48}
					fill={WOOD_FILL_DARK}
					stroke={WOOD_STROKE}
					strokeWidth={1.1}
				/>
				{/* Top rail bottom alignment line */}
				<line
					x1={72}
					y1={102}
					x2={208}
					y2={102}
					stroke={DIM_COLOR}
					strokeWidth={1}
					strokeDasharray="4 2"
				/>
				{/* First pin center line */}
				<line
					x1={72}
					y1={134}
					x2={208}
					y2={134}
					stroke="#69c300"
					strokeWidth={1}
					strokeDasharray="3 2"
				/>

				{/* Translucent blue jig overlaid on right side */}
				<rect
					x={168}
					y={76}
					width={36}
					height={126}
					rx={2}
					fill={DIM_COLOR}
					fillOpacity={0.14}
					stroke={DIM_COLOR}
					strokeWidth={1.1}
				/>
				{/* Jig alignment mark + drill bushing holes */}
				<line x1={168} y1={102} x2={204} y2={102} stroke={DIM_COLOR} strokeWidth={1.6} />
				<circle cx={186} cy={134} r={4} fill="#ffffff" stroke={DIM_COLOR} strokeWidth={1.3} />
				<circle cx={186} cy={166} r={4} fill="#ffffff" stroke={DIM_COLOR} strokeWidth={1.3} />
				<circle cx={186} cy={194} r={4} fill="#ffffff" stroke={DIM_COLOR} strokeWidth={1.3} />

				{/* Top rail width dim */}
				<line x1={100} y1={54} x2={112} y2={54} stroke={DIM_COLOR} strokeWidth={0.8} />
				<line x1={105} y1={54} x2={105} y2={102} stroke={DIM_COLOR} strokeWidth={1} />
				<text x={109} y={81} textAnchor="start" fontSize={8.5} fontWeight={600} fill={DIM_COLOR}>
					{topRailStr}
				</text>

				{/* First pin offset dim */}
				<line x1={152} y1={54} x2={162} y2={54} stroke="#69c300" strokeWidth={0.8} />
				<line x1={157} y1={54} x2={157} y2={134} stroke="#69c300" strokeWidth={1} />
				<text x={153} y={121} textAnchor="end" fontSize={8.5} fontWeight={600} fill="#4d8f00">
					{firstPinStr}
				</text>

				{/* Pitch dim between first two holes */}
				<text x={162} y={154} textAnchor="end" fontSize={8.5} fill={DIM_COLOR}>
					{pitchStr}
				</text>
				<text x={186} y={71} textAnchor="middle" fontSize={8.5} fill={DIM_COLOR}>
					Align jig
				</text>
			</g>
		</svg>
	);
}

function ControlArmDetailSvg({ plan }: { plan: ShutterPlan }) {
	const isHidden = plan.effectiveControlArm === "hidden";
	const pitchStr = formatSixteenths(plan.louverPitchSixteenths);
	const spanSixteenths = (plan.louverCount - 1) * plan.louverPitchSixteenths;
	const lengthStr = isHidden
		? formatSixteenths(plan.controlArmLengthSixteenths ?? spanSixteenths + 5)
		: formatSixteenths(spanSixteenths);

	return (
		<svg
			viewBox="0 0 560 96"
			className="w-full h-auto"
			role="img"
			aria-label={
				isHidden
					? `Hidden stainless control arm detail, cut to ${lengthStr}`
					: `Front wood control rod detail, ${pitchStr} staple spacing`
			}
		>
			{/* Dimension line at top */}
			<line x1={52} y1={14} x2={52} y2={34} stroke={DIM_COLOR} strokeWidth={0.9} />
			<line x1={508} y1={14} x2={508} y2={34} stroke={DIM_COLOR} strokeWidth={0.9} />
			<line x1={52} y1={22} x2={508} y2={22} stroke={DIM_COLOR} strokeWidth={1} />
			<rect x={224} y={12} width={112} height={18} fill="#ffffff" />
			<text
				x={280}
				y={25}
				textAnchor="middle"
				fontSize={10.5}
				fontWeight={600}
				fill={DIM_COLOR}
			>
				{isHidden ? `Cut to ${lengthStr}` : `Pin span ${lengthStr}`}
			</text>

			{isHidden ? (
				<g>
					{/* Left bar segment */}
					<rect
						x={52}
						y={42}
						width={212}
						height={14}
						rx={2}
						fill={METAL_FILL}
						stroke={METAL_STROKE}
						strokeWidth={1.2}
					/>
					{/* Right bar segment */}
					<rect
						x={296}
						y={42}
						width={212}
						height={14}
						rx={2}
						fill={METAL_FILL}
						stroke={METAL_STROKE}
						strokeWidth={1.2}
					/>
					{/* Break squiggle */}
					<path
						d="M 264 38 L 274 60 M 286 38 L 296 60"
						stroke={MUTED_COLOR}
						strokeWidth={1.2}
						strokeDasharray="3 2"
					/>
					{/* Slotted tabs */}
					{[74, 142, 210, 350, 418, 486].map((tx) => (
						<g key={tx}>
							<rect
								x={tx - 5}
								y={56}
								width={10}
								height={10}
								rx={2}
								fill={METAL_FILL}
								stroke={METAL_STROKE}
								strokeWidth={1}
							/>
							<circle cx={tx} cy={61} r={2} fill="#ffffff" stroke={METAL_STROKE} strokeWidth={0.9} />
						</g>
					))}
					{/* Pitch callout */}
					<line x1={74} y1={72} x2={142} y2={72} stroke={DIM_COLOR} strokeWidth={0.9} />
					<text x={108} y={84} textAnchor="middle" fontSize={9} fontWeight={600} fill={DIM_COLOR}>
						{pitchStr} on center
					</text>
					<text x={390} y={84} textAnchor="middle" fontSize={9} fill={MUTED_COLOR}>
						{plan.louverCount} louver tabs · includes 5/16&quot; end margin
					</text>
				</g>
			) : (
				<g>
					{/* Front wood control rod */}
					<rect
						x={52}
						y={42}
						width={456}
						height={14}
						rx={4}
						fill={WOOD_FILL}
						stroke={WOOD_STROKE}
						strokeWidth={1.2}
					/>
					{[80, 148, 216, 284, 352, 420, 480].map((sx) => (
						<rect
							key={sx}
							x={sx - 2}
							y={45}
							width={4}
							height={8}
							rx={1}
							fill="#475569"
						/>
					))}
					<text x={280} y={76} textAnchor="middle" fontSize={9.5} fill={MUTED_COLOR}>
						Front wood tilt rod · {plan.louverCount} staples spaced at {pitchStr} on center
					</text>
				</g>
			)}
		</svg>
	);
}

export function ShutterSchematics({
	plan,
	rabbetTip,
	beadTip,
}: ShutterSchematicsProps) {
	return (
		<section className="rounded-md border border-primary-200 bg-white p-4 md:p-5">
			<div className="flex flex-wrap items-baseline justify-between gap-2">
				<div>
					<h3 className="text-base font-semibold text-primary-900">
						Detailed joinery &amp; shop schematics
					</h3>
					<p className="mt-0.5 text-xs text-primary-500">
						Dimensions update live for your{" "}
						{formatSixteenths(plan.input.widthSixteenths)} ×{" "}
						{formatSixteenths(plan.input.heightSixteenths)} panel (not to scale)
					</p>
				</div>
				<div className="flex flex-wrap items-center gap-3 text-xs text-primary-600">
					{plan.input.louverType === "movable" && rabbetTip && (
						<span>Closing rabbet {rabbetTip}</span>
					)}
					{beadTip && <span>Bead detail {beadTip}</span>}
				</div>
			</div>

			<div className="mt-4 space-y-5">
				<div className="border-t border-primary-100 pt-4">
					<RailRabbetDetailSvg plan={plan} />
				</div>

				<div className="border-t border-primary-100 pt-4">
					<LouverProfileDetailSvg plan={plan} />
				</div>

				<div className="border-t border-primary-100 pt-4">
					<JoineryAndJigDetailSvg plan={plan} />
				</div>

				{plan.input.louverType === "movable" && (
					<div className="border-t border-primary-100 pt-4">
						<ControlArmDetailSvg plan={plan} />
					</div>
				)}
			</div>
		</section>
	);
}
