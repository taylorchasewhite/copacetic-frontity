import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { htmlToDOM } from "html-react-parser";

const root = new URL("../", import.meta.url);
const documents = {
  facebookOne: {
    url: "https://rstudio-pubs-static.s3.amazonaws.com/133550_c819e2f469ca4210ab070ff87ff8d6b3.html",
    report: "https://rpubs.com/taylorwhite/eda_facebook_data",
  },
  facebookTwo: {
    url: "https://rstudio-pubs-static.s3.amazonaws.com/139675_ca45bb345b3f4ccc9a6ef48fc5f371e7.html",
    report: "https://rpubs.com/taylorwhite/facebookDataTwoVariables",
  },
  diamonds: {
    url: "https://rstudio-pubs-static.s3.amazonaws.com/139931_db20a228c4ca4487af25448822c73a30.html",
    report: "https://rpubs.com/taylorwhite/diamondPricing",
  },
};

const selections = [
  {
    id: "friends-by-age",
    document: "facebookTwo",
    matches: (code) =>
      code.includes('ggtitle("Average Friend Count By Age")') &&
      code.includes("fun.y=median"),
    title: "How does friend count vary with age?",
    alt: "Friend counts by age, with mean, median, and 10th and 90th percentile lines over the individual observations.",
    caption: "The purple line shows the mean, green the median, and red and blue the 10th and 90th percentiles. The plot zooms to ages 13-70 and friend counts up to 1,000.",
    takeaway: "Averages alone hide the spread. Overlaying summaries on individual observations makes the variation within each age easier to see.",
  },
  {
    id: "friends-by-gender",
    document: "facebookOne",
    matches: (code) =>
      code.includes("coord_cartesian(ylim = c(0, 250))") &&
      code.includes("Number Of Friends By Gender"),
    title: "Comparing friend counts by gender",
    alt: "Boxplots comparing female and male friend counts, zoomed to the range from zero to 250 friends.",
    caption: "The box contains the middle 50% of observations; its central line is the median. This view zooms to 0-250 friends rather than removing high-count observations from the calculation.",
    takeaway: "In this practice dataset, the female median is 96 friends and the male median is 74. That describes this dataset, not a claim about all Facebook users.",
  },
  {
    id: "friend-count-transformations",
    document: "facebookOne",
    matches: (code) =>
      code.includes("grid.arrange(normalPlot,log10Plot1,sqrtPlot,ncol=1)"),
    title: "Seeing a long tail with different scales",
    alt: "Three histograms of friend counts: untransformed counts, log base 10 of friend count plus one, and the square root of friend count.",
    caption: "The same friend-count data shown without a transformation, with log10(friend count + 1), and with a square-root transformation. Adding one allows zero-friend observations in the logarithmic view.",
    takeaway: "A few very large friend counts can dominate a plot. Comparing scales helps reveal the bulk of the distribution without changing the underlying observations.",
    includeCodeFrom: (code) =>
      code.includes("normalPlot<-qplot") ||
      code.includes("log10Plot1<-qplot"),
  },
  {
    id: "diamond-price-and-clarity",
    document: "diamonds",
    matches: (code) =>
      code.includes("color=clarity") &&
      code.includes("Price log10 by Cube-Root of Carat and Clarity"),
    title: "Diamond prices: weight is not the whole story",
    alt: "Diamond price against carat weight, colored by clarity, with a cube-root carat scale and logarithmic price scale.",
    caption: "Each point is a diamond; color indicates clarity. Carat uses a cube-root scale and price a log10 scale. The displayed ranges are 0.2-3 carats and $350-$15,000.",
    takeaway: "Diamonds of similar weight can have very different prices. Coloring by clarity exposes another part of that relationship; this plot is exploratory, not a price prediction by itself.",
  },
];

function text(node) {
  return node.type === "text"
    ? node.data
    : (node.children ?? []).map(text).join("");
}

function* walk(nodes) {
  for (const node of nodes) {
    yield node;
    yield* walk(node.children ?? []);
  }
}

function readPlots(html) {
  const plots = [];
  const chunks = [];
  let code = "";
  for (const node of walk(htmlToDOM(html))) {
    if (node.name === "pre") {
      code = text(node);
      chunks.push(code);
    }
    if (
      node.name === "img" &&
      node.attribs.src?.startsWith("data:image/png;base64,")
    ) {
      plots.push({ code, chunks: [...chunks], src: node.attribs.src });
    }
  }
  return plots;
}

const sources = new Map(
  await Promise.all(
    Object.entries(documents).map(async ([key, document]) => {
      const response = await fetch(document.url);
      if (!response.ok) {
        throw new Error(`Cannot import ${key}: HTTP ${response.status}`);
      }
      return [key, readPlots(await response.text())];
    })
  )
);

const imported = selections.map((selection) => {
  const matches = sources
    .get(selection.document)
    .filter((plot) => selection.matches(plot.code));
  if (matches.length !== 1) {
    throw new Error(
      `Expected one ${selection.id} plot, found ${matches.length}`
    );
  }
  const plot = matches[0];
  const image = Buffer.from(
    plot.src.slice("data:image/png;base64,".length),
    "base64"
  );
  if (
    !image.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex")) ||
    image.toString("ascii", 12, 16) !== "IHDR"
  ) {
    throw new Error(`Invalid PNG for ${selection.id}`);
  }
  const code = selection.includeCodeFrom
    ? [
        ...plot.chunks.filter(selection.includeCodeFrom),
        plot.code,
      ].join("\n\n")
    : plot.code;
  return {
    image,
    metadata: {
      id: selection.id,
      title: selection.title,
      alt: selection.alt,
      caption: selection.caption,
      takeaway: selection.takeaway,
      src: `/r/working-with-r/${selection.id}.png`,
      width: image.readUInt32BE(16),
      height: image.readUInt32BE(20),
      report: documents[selection.document].report,
      source: documents[selection.document].url,
      code,
    },
  };
});

const imageDirectory = new URL("public/r/working-with-r/", root);
const dataDirectory = new URL("src/data/", root);
await mkdir(imageDirectory, { recursive: true });
await mkdir(dataDirectory, { recursive: true });
await Promise.all(
  imported.map(({ image, metadata }) =>
    writeFile(new URL(`${metadata.id}.png`, imageDirectory), image)
  )
);
await writeFile(
  new URL("working-with-r.json", dataDirectory),
  `${JSON.stringify(imported.map(({ metadata }) => metadata), null, 2)}\n`
);
console.log(
  `Imported ${imported.length} original R plots to ${fileURLToPath(imageDirectory)}`
);
