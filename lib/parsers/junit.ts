import { assertDuration, assertName, firstNonEmptyLine, toFailure } from './limits.ts';
import {
  ParseError,
  type NormalizedReport,
  type NormalizedTest,
  type TestStatus,
} from './types.ts';
import {
  assertNoDoctype,
  asNode,
  attribute,
  children,
  parseXml,
  textOf,
  type XmlNode,
} from './xml.ts';

const OUTCOME_CHILDREN: ReadonlyArray<{ tag: string; status: TestStatus }> = [
  { tag: 'failure', status: 'failed' },
  { tag: 'error', status: 'error' },
  { tag: 'skipped', status: 'skipped' },
];

const TIME_PATTERN = /^\d+(\.\d+)?$/;
// An ISO date-time with no zone suffix; Date.parse would read it in the server's zone.
const OFFSETLESS_TIMESTAMP = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/;

function secondsToMs(value: string, location: string): number {
  if (!TIME_PATTERN.test(value)) {
    throw new ParseError(
      `time attribute "${value}" is not a plain non-negative number of seconds`,
      {
        field: 'time',
        location,
      },
    );
  }
  return Math.round(Number(value) * 1000);
}

/** The element's `time` in milliseconds, or undefined when the attribute is absent or empty. */
function timeOf(node: XmlNode, location: string): number | undefined {
  const value = attribute(node, 'time');
  return value === undefined || value === '' ? undefined : secondsToMs(value, location);
}

/** Reads a testsuite timestamp as UTC when it carries no offset, so output is server-independent. */
function parseTimestamp(value: string): number {
  return Date.parse(OFFSETLESS_TIMESTAMP.test(value) ? `${value}Z` : value);
}

function requiredAttribute(node: XmlNode, name: string, location: string): string {
  const value = attribute(node, name);
  if (value === undefined) {
    throw new ParseError(`testcase is missing the ${name} attribute`, { field: name, location });
  }
  return value;
}

function toTest(testcase: XmlNode, location: string): NormalizedTest {
  const suite = assertName('suite', requiredAttribute(testcase, 'classname', location), location);
  const name = assertName('name', requiredAttribute(testcase, 'name', location), location);
  const testLocation = `${location}, testcase "${name}"`;
  const durationMs = assertDuration(
    'test',
    'time',
    timeOf(testcase, testLocation) ?? 0,
    testLocation,
  );

  for (const outcome of OUTCOME_CHILDREN) {
    const [element] = children(testcase, outcome.tag);
    if (element === undefined) continue;
    if (outcome.status === 'skipped') return { suite, name, status: 'skipped', durationMs };
    const detail = textOf(element);
    const messageAttribute = attribute(element, 'message');
    const message =
      messageAttribute === undefined || messageAttribute.trim() === ''
        ? firstNonEmptyLine(detail)
        : messageAttribute;
    return {
      suite,
      name,
      status: outcome.status,
      durationMs,
      failure: toFailure(message, detail, `${location}, testcase "${name}"`),
    };
  }
  return { suite, name, status: 'passed', durationMs };
}

interface Roots {
  readonly suites: XmlNode[];
  /** Testcases directly under a `testsuites` wrapper, as Node's built-in test runner writes them. */
  readonly bareTestcases: XmlNode[];
}

function roots(document: XmlNode, location: string): Roots {
  const wrapper = asNode(document['testsuites']);
  if (wrapper !== undefined) {
    return {
      suites: children(wrapper, 'testsuite'),
      bareTestcases: children(wrapper, 'testcase'),
    };
  }
  const single = asNode(document['testsuite']);
  if (single !== undefined) return { suites: [single], bareTestcases: [] };
  throw new ParseError('Expected a testsuite or testsuites root element', { location });
}

/**
 * Merges one or more JUnit XML files into a single report. Blank files and files without
 * testcases contribute nothing; the caller decides whether an empty report is acceptable.
 */
export function parseJunit(files: readonly string[]): NormalizedReport {
  const tests: NormalizedTest[] = [];
  let durationMs = 0;
  let earliestStart: number | undefined;

  files.forEach((file, index) => {
    if (file.trim() === '') return;
    const fileLocation = `file ${index + 1}`;
    assertNoDoctype(file);
    const document = parseXml(file);
    const { suites, bareTestcases } = roots(document, fileLocation);

    // The wrapper's own time, when present, spans its testsuites too, so bare testcases add
    // only their own times.
    const bareTests = bareTestcases.map((testcase) => toTest(testcase, fileLocation));
    tests.push(...bareTests);
    durationMs += bareTests.reduce((total, test) => total + test.durationMs, 0);
    assertDuration('report', 'time', durationMs, fileLocation);

    for (const suite of suites) {
      const suiteName = attribute(suite, 'name');
      const location =
        suiteName === undefined ? fileLocation : `${fileLocation}, testsuite "${suiteName}"`;
      if (children(suite, 'testsuite').length > 0) {
        throw new ParseError('A testsuite nested inside a testsuite is not supported', {
          location,
        });
      }
      const suiteTests = children(suite, 'testcase').map((testcase) => toTest(testcase, location));
      tests.push(...suiteTests);

      durationMs +=
        timeOf(suite, location) ?? suiteTests.reduce((total, test) => total + test.durationMs, 0);
      assertDuration('report', 'time', durationMs, location);

      const timestamp = attribute(suite, 'timestamp');
      const started = timestamp === undefined ? Number.NaN : parseTimestamp(timestamp);
      if (!Number.isNaN(started) && (earliestStart === undefined || started < earliestStart)) {
        earliestStart = started;
      }
    }
  });

  return earliestStart === undefined
    ? { tests, durationMs }
    : { tests, startedAt: new Date(earliestStart).toISOString(), durationMs };
}
