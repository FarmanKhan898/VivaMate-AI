import { Fragment } from "react";

function decodeEntities(text) {
  const named = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
  return text.replace(/&(?:#x([\da-f]+)|#(\d+)|([a-z]+));/gi, (entity, hex, decimal, name) => {
    if (hex || decimal) {
      const value = Number.parseInt(hex || decimal, hex ? 16 : 10);
      try { return Number.isFinite(value) ? String.fromCodePoint(value) : entity; }
      catch { return entity; }
    }
    return named[name.toLowerCase()] ?? entity;
  });
}

function InlineText({ text }) {
  const pattern = /(\*\*(.+?)\*\*|__(.+?)__|`([^`]+)`|\*(.+?)\*|_(.+?)_|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|<br\s*\/?>)/gi;
  const parts = [];
  let cursor = 0;
  let index = 0;

  for (const match of text.matchAll(pattern)) {
    const start = match.index;
    if (start > cursor) parts.push(<Fragment key={`text-${index++}`}>{text.slice(cursor, start)}</Fragment>);
    if (match[2] || match[3]) parts.push(<strong key={`bold-${index++}`}>{match[2] || match[3]}</strong>);
    else if (match[4]) parts.push(<code key={`code-${index++}`}>{match[4]}</code>);
    else if (match[5] || match[6]) parts.push(<em key={`italic-${index++}`}>{match[5] || match[6]}</em>);
    else if (match[7] && match[8]) parts.push(<a key={`link-${index++}`} href={match[8]} target="_blank" rel="noreferrer">{match[7]}</a>);
    else if (/^<br/i.test(match[0])) parts.push(<br key={`break-${index++}`} />);
    cursor = start + match[0].length;
  }

  if (cursor < text.length) parts.push(<Fragment key={`text-${index}`}>{text.slice(cursor)}</Fragment>);
  return parts;
}

function isListItem(line) {
  return /^\s*(?:[-*+]\s+|\d+[.)]\s+)/.test(line);
}

function splitTableRow(line) {
  return line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((cell) => cell.trim()).filter(Boolean);
}

function isTableDivider(cells) {
  return cells.length > 1 && cells.every((cell) => /^:?-{3,}:?$/.test(cell));
}

function Table({ headers, rows, tableKey }) {
  return (
    <div className="formatted-table-wrap" key={tableKey}>
      <table>
        <thead><tr>{headers.map((cell, index) => <th key={`${index}-${cell}`}><InlineText text={cell} /></th>)}</tr></thead>
        <tbody>{rows.map((row, rowIndex) => <tr key={`row-${rowIndex}`}>{headers.map((_, cellIndex) => <td key={`cell-${cellIndex}`}><InlineText text={row[cellIndex] || ""} /></td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

function parseCompactTable(line, tableKey) {
  if (!line.includes("|")) return null;
  const cells = splitTableRow(line);
  const dividerStart = cells.findIndex((cell) => /^:?-{3,}:?$/.test(cell));
  if (dividerStart < 2) return null;
  let dividerEnd = dividerStart;
  while (dividerEnd < cells.length && /^:?-{3,}:?$/.test(cells[dividerEnd])) dividerEnd += 1;
  const headers = cells.slice(0, dividerStart);
  const columnCount = dividerEnd - dividerStart;
  if (columnCount !== headers.length || columnCount < 2) return null;
  const data = cells.slice(dividerEnd);
  const rows = [];
  for (let cursor = 0; cursor + columnCount <= data.length; cursor += columnCount) rows.push(data.slice(cursor, cursor + columnCount));
  if (!rows.length) return null;
  return <Table headers={headers} rows={rows} tableKey={tableKey} />;
}

function FormattedText({ text, className = "" }) {
  const normalizedText = decodeEntities(String(text || "").replace(/\\(.)/g, (escaped, character) => "\\`*_{}[]()#+-.!|>".includes(character) ? character : escaped));
  const lines = normalizedText.replace(/\r\n?/g, "\n").replace(/^(#{1,4})\s*\n(?=\S)/gm, "$1 ").split("\n");
  const blocks = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];
    if (!line.trim()) { index += 1; continue; }

    if (/^\s*```/.test(line)) {
      const language = line.trim().slice(3).trim();
      const code = [];
      index += 1;
      while (index < lines.length && !/^\s*```/.test(lines[index])) code.push(lines[index++]);
      if (index < lines.length) index += 1;
      blocks.push(<pre key={`code-${blocks.length}`} data-language={language || undefined}><code>{code.join("\n")}</code></pre>);
      continue;
    }

    const compactTable = parseCompactTable(line, `table-${blocks.length}`);
    if (compactTable) {
      blocks.push(compactTable);
      index += 1;
      continue;
    }

    if (line.includes("|") && index + 1 < lines.length) {
      const headers = splitTableRow(line);
      const divider = splitTableRow(lines[index + 1]);
      if (headers.length > 1 && headers.length === divider.length && isTableDivider(divider)) {
        const rows = [];
        index += 2;
        while (index < lines.length && lines[index].includes("|")) {
          const row = splitTableRow(lines[index]);
          if (row.length !== headers.length) break;
          rows.push(row);
          index += 1;
        }
        blocks.push(<Table key={`table-${blocks.length}`} headers={headers} rows={rows} tableKey={`table-${blocks.length}`} />);
        continue;
      }
    }

    const heading = line.match(/^\s{0,3}(#{1,4})\s+(.+)$/);
    if (heading) {
      const level = heading[1].length;
      const Heading = `h${level}`;
      blocks.push(<Heading key={`heading-${blocks.length}`}><InlineText text={heading[2]} /></Heading>);
      index += 1;
      continue;
    }

    if (/^\s*(?:---+|___+|\*\*\*+)\s*$/.test(line)) {
      blocks.push(<hr key={`rule-${blocks.length}`} />);
      index += 1;
      continue;
    }

    if (/^\s*>\s?/.test(line)) {
      const quote = [];
      while (index < lines.length && /^\s*>\s?/.test(lines[index])) quote.push(lines[index++].replace(/^\s*>\s?/, ""));
      blocks.push(<blockquote key={`quote-${blocks.length}`}><p><InlineText text={quote.join(" ")} /></p></blockquote>);
      continue;
    }

    if (isListItem(line)) {
      const ordered = /^\s*\d+[.)]\s+/.test(line);
      const items = [];
      while (index < lines.length && isListItem(lines[index]) && /^\s*\d+[.)]\s+/.test(lines[index]) === ordered) {
        const item = lines[index].replace(ordered ? /^\s*\d+[.)]\s+/ : /^\s*[-*+]\s+/, "");
        items.push(item);
        index += 1;
      }
      const List = ordered ? "ol" : "ul";
      blocks.push(<List key={`list-${blocks.length}`}>{items.map((item, itemIndex) => <li key={`${itemIndex}-${item}`}><InlineText text={item} /></li>)}</List>);
      continue;
    }

    const paragraph = [line.trim()];
    index += 1;
    while (index < lines.length && lines[index].trim() && !/^\s{0,3}#{1,4}\s+/.test(lines[index]) && !/^\s*```/.test(lines[index]) && !/^\s*(?:---+|___+|\*\*\*+)\s*$/.test(lines[index]) && !isListItem(lines[index]) && !/^\s*>\s?/.test(lines[index])) {
      paragraph.push(lines[index].trim());
      index += 1;
    }
    blocks.push(<p key={`paragraph-${blocks.length}`}><InlineText text={paragraph.join(" ")} /></p>);
  }

  return <div className={`formatted-text ${className}`.trim()}>{blocks}</div>;
}

export default FormattedText;
