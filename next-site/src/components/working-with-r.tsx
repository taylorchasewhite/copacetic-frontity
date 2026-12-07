import Image from "next/image";
import plots from "@/data/working-with-r.json";

const reports = [
  ["Hello, World!", "helloworld"],
  ["Plotting data, XKCD style", "xkcd1"],
  ["Facebook data: distributions and summaries", "eda_facebook_data"],
  ["Facebook data: relationships between variables", "facebookDataTwoVariables"],
  ["Predicting the price of diamonds", "diamondPricing"],
];

const originalGallery = [
  ["Average friend count by age", "Unknown.png"],
  ["Number of friends by gender", "Unknown-1.png"],
  ["Friend count by tenure transformations", "Unknown-2.png"],
  ["Diamond price by cut and clarity", "Unknown-3.png"],
];

export function WorkingWithR() {
  return (
    <div>
      <p>
        I started learning R to explore data, build statistical models, and turn
        numbers into something easier to understand. Here are a few examples from
        my early experiments with R Markdown and ggplot2, including the
        hand-drawn look of the XKCD theme.
      </p>
      <p>
        These are the original plots rendered by R, not screenshots or
        recreations. Browse the figures here, expand the code when you want the
        details, or follow a notebook link for the complete setup and analysis.
      </p>
      <aside className="my-6 border-l-4 border-accent-500 bg-accent-50 px-5 py-3">
        <p className="my-0">
          <strong>About the data:</strong> The Facebook examples use Udacity&apos;s
          synthetic &quot;pseudo Facebook&quot; practice dataset, not actual
          users&apos; records. The diamond examples use ggplot2&apos;s{" "}
          <code>diamonds</code> dataset. These are learning exercises from 2015,
          not current Facebook statistics.
        </p>
      </aside>
      <nav aria-label="R visualization sections">
        <p className="mb-2 font-semibold">Explore the plots</p>
        <ul>
          {plots.map((plot) => (
            <li key={plot.id}>
              <a href={`#${plot.id}`}>{plot.title}</a>
            </li>
          ))}
        </ul>
      </nav>
      {plots.map((plot) => (
        <section
          key={plot.id}
          id={plot.id}
          className="my-10 scroll-mt-24 border-t border-primary-100 pt-4"
        >
          <h2>{plot.title}</h2>
          <p>{plot.takeaway}</p>
          <figure>
            <a
              href={plot.src}
              aria-label={`Open full-size plot: ${plot.title}`}
              className="block"
            >
              <Image
                src={plot.src}
                alt={plot.alt}
                width={plot.width}
                height={plot.height}
                className="my-0 h-auto w-full"
                sizes="(max-width: 1150px) 92vw, 1000px"
              />
            </a>
            <figcaption>{plot.caption}</figcaption>
          </figure>
          <details className="my-4 rounded-md border border-primary-200 px-4 py-3">
            <summary className="cursor-pointer font-semibold">
              View original R code
            </summary>
            <p className="text-sm">
              Copied unchanged from the published notebook. Packages, data
              loading, and any earlier helper definitions are in the{" "}
              <a href={plot.report}>complete analysis</a>.
            </p>
            <pre className="max-w-full overflow-x-auto">
              <code className="language-r">{plot.code}</code>
            </pre>
          </details>
          <p className="text-sm">
            <a href={plot.src}>Open full-size graph</a>
            {" | "}
            <a href={plot.report}>Read the full notebook</a>
          </p>
        </section>
      ))}
      <h2>Explore the original notebooks</h2>
      <p>
        These contain the complete code, intermediate plots, and my notes as I
        worked through each exercise.
      </p>
      <ul>
        {reports.map(([title, slug]) => (
          <li key={slug}>
            <a href={`https://rpubs.com/taylorwhite/${slug}`}>{title}</a>
          </li>
        ))}
      </ul>
      <details className="my-6 rounded-md border border-primary-200 px-4 py-3">
        <summary className="cursor-pointer font-semibold">
          Original 2016 gallery
        </summary>
        <p>
          The images originally attached to this post are still available here.
          The inline examples above come directly from the published notebooks.
        </p>
        <ul>
          {originalGallery.map(([title, filename]) => (
            <li key={filename}>
              <a
                href={`https://www.old.taylorchasewhite.com/wp-content/uploads/${filename}`}
              >
                {title}
              </a>
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}
