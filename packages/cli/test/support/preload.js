// Loaded with `node --import` by the CLI tests: installs a fetch stub chosen by DOU_STUB.
import { stubFetch, deftechRoutes, vacancyRoutes, html, DEFTECH } from "./fetch-stub.js";

const scenarios = {
  deftech: () => ({ ...deftechRoutes(), ...vacancyRoutes() }),
  "server-error": () => ({ [`GET ${DEFTECH}`]: () => html("oops", { status: 500 }) }),
  none: () => ({}),
};

const make = scenarios[process.env.DOU_STUB ?? "none"];
if (!make) throw new Error(`unknown DOU_STUB ${process.env.DOU_STUB}`);
const { calls } = stubFetch(make());
if (process.env.DOU_STUB_LOG) {
  process.on("exit", () => {
    process.stderr.write(`[stub] ${calls.length} requests\n`);
  });
}
