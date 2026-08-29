import { ParsedTag, TagType } from '../types';

export function parseShortcodeTokens(str: string): string[] {
  const tokens: string[] = [];
  let current = '';
  let inQuotes = false;
  let quoteChar = '';

  for (let i = 0; i < str.length; i++) {
    const char = str[i];
    if ((char === '"' || char === "'") && (i === 0 || str[i - 1] !== '\\')) {
      if (inQuotes && char === quoteChar) {
        inQuotes = false;
        quoteChar = '';
      } else if (!inQuotes) {
        inQuotes = true;
        quoteChar = char;
      } else {
        current += char;
      }
    } else if (char === ' ' || char === '\t' || char === '\n') {
      if (inQuotes) {
        current += char;
      } else if (current.length > 0) {
        tokens.push(current);
        current = '';
      }
    } else {
      current += char;
    }
  }

  if (current.length > 0) {
    tokens.push(current);
  }

  return tokens;
}

export function parseSingleTag(tagText: string, contentInside?: string): ParsedTag | null {
  const trimmed = tagText.trim();
  if (!trimmed.startsWith('[') || !trimmed.endsWith(']')) return null;

  const inner = trimmed.slice(1, -1).trim();
  const tokens = parseShortcodeTokens(inner);
  if (tokens.length === 0) return null;

  const typeToken = tokens[0];
  const isRequired = typeToken.endsWith('*');
  const baseType = (isRequired ? typeToken.slice(0, -1) : typeToken).toLowerCase() as TagType;

  const validTypes: TagType[] = [
    'text', 'email', 'url', 'tel', 'number', 'date', 'textarea',
    'select', 'checkbox', 'radio', 'acceptance', 'quiz', 'file', 'submit', 'group'
  ];

  if (!validTypes.includes(baseType)) {
    return null;
  }

  let name = '';
  const options: string[] = [];
  const values: string[] = [];
  const classes: string[] = [];
  let idAttr: string | undefined;
  let placeholder: string | undefined;
  let defaultValue: string | undefined;
  let min: number | string | undefined;
  let max: number | string | undefined;
  let step: number | undefined;
  let rows: number | undefined;
  let cols: number | undefined;
  let filetypes: string[] | undefined;
  let limitBytes: number | undefined;
  let isExclusive = false;
  const quizPairs: Array<{ question: string; answer: string }> = [];

  const remainingTokens = tokens.slice(1);

  if (baseType === 'submit') {
    if (remainingTokens.length > 0) {
      defaultValue = remainingTokens.join(' ').replace(/^"(.*)"$/, '$1');
    } else {
      defaultValue = 'Send';
    }
  } else {
    // First non-option token is usually the name
    let foundName = false;

    for (let i = 0; i < remainingTokens.length; i++) {
      const token = remainingTokens[i];

      if (!foundName && !token.includes(':') && !token.startsWith('"') && !token.startsWith("'")) {
        name = token;
        foundName = true;
        continue;
      }

      // Check options
      if (token.startsWith('id:')) {
        idAttr = token.slice(3);
      } else if (token.startsWith('class:')) {
        classes.push(token.slice(6));
      } else if (token.startsWith('placeholder:') || token === 'placeholder') {
        if (token.startsWith('placeholder:')) {
          placeholder = token.slice(12);
        } else if (i + 1 < remainingTokens.length && !remainingTokens[i + 1].includes(':')) {
          placeholder = remainingTokens[i + 1].replace(/^"(.*)"$/, '$1');
          i++; // skip next
        }
      } else if (token.startsWith('default:')) {
        defaultValue = token.slice(8);
      } else if (token.startsWith('min:')) {
        const val = token.slice(4);
        min = isNaN(Number(val)) ? val : Number(val);
      } else if (token.startsWith('max:')) {
        const val = token.slice(4);
        max = isNaN(Number(val)) ? val : Number(val);
      } else if (token.startsWith('step:')) {
        step = Number(token.slice(5));
      } else if (token.startsWith('filetypes:')) {
        filetypes = token.slice(10).split('|').map(s => s.trim().toLowerCase());
      } else if (token.startsWith('limit:')) {
        const rawLim = token.slice(6).toLowerCase();
        if (rawLim.endsWith('mb')) {
          limitBytes = parseFloat(rawLim) * 1024 * 1024;
        } else if (rawLim.endsWith('kb')) {
          limitBytes = parseFloat(rawLim) * 1024;
        } else if (rawLim.endsWith('b') || !isNaN(Number(rawLim))) {
          limitBytes = parseFloat(rawLim);
        }
      } else if (token === 'exclusive') {
        isExclusive = true;
      } else if (token.match(/^\d+x\d+$/)) {
        // e.g. 40x5 for textarea
        const [c, r] = token.split('x');
        cols = parseInt(c, 10);
        rows = parseInt(r, 10);
      } else if (token.startsWith('"') || token.startsWith("'")) {
        const unquoted = token.slice(1, -1);
        if (baseType === 'quiz') {
          const [q, a] = unquoted.split('|');
          if (q && a) {
            quizPairs.push({ question: q.trim(), answer: a.trim() });
          }
        } else {
          values.push(unquoted);
        }
      } else {
        options.push(token);
      }
    }
  }

  return {
    raw: tagText,
    type: baseType,
    isRequired,
    name: name || (baseType === 'submit' ? 'submit' : 'field_' + Math.random().toString(36).substring(2, 7)),
    options,
    values,
    classes,
    idAttr,
    placeholder,
    defaultValue,
    min,
    max,
    step,
    rows,
    cols,
    filetypes,
    limitBytes,
    isExclusive,
    quizPairs,
    contentInside
  };
}

export function extractAllFormTags(content: string): ParsedTag[] {
  const tags: ParsedTag[] = [];
  
  // First extract paired tags like [acceptance ...] text [/acceptance]
  const pairedRegex = /\[acceptance\*?\s+([^\]]+)\]([\s\S]*?)\[\/acceptance\]/g;
  let match: RegExpExecArray | null;

  const pairedIndices: Array<{ start: number; end: number }> = [];

  while ((match = pairedRegex.exec(content)) !== null) {
    const rawMatch = match[0];
    const tagHeader = `[acceptance ${match[1]}]`;
    const insideText = match[2];
    const parsed = parseSingleTag(tagHeader, insideText);
    if (parsed) {
      parsed.raw = rawMatch;
      tags.push(parsed);
    }
    pairedIndices.push({ start: match.index, end: match.index + rawMatch.length });
  }

  // Then single tags [type* name ...]
  const singleRegex = /\[([a-zA-Z*_-]+)([^\]]*)\]/g;
  while ((match = singleRegex.exec(content)) !== null) {
    const start = match.index;
    const end = match.index + match[0].length;

    // Check if inside paired tag
    const isInsidePaired = pairedIndices.some(p => start >= p.start && end <= p.end);
    if (isInsidePaired) continue;

    if (match[0].startsWith('[/')) continue; // closing tag

    const parsed = parseSingleTag(match[0]);
    if (parsed) {
      tags.push(parsed);
    }
  }

  return tags;
}

export function getAvailableMailTags(content: string): string[] {
  const tags = extractAllFormTags(content);
  const names = tags
    .filter(t => t.type !== 'submit' && t.type !== 'group')
    .map(t => t.name)
    .filter(Boolean);
  
  // Deduplicate
  return Array.from(new Set(names));
}

export function buildTagString(
  type: TagType,
  isRequired: boolean,
  name: string,
  options: {
    placeholder?: string;
    defaultValue?: string;
    classes?: string;
    idAttr?: string;
    values?: string[];
    min?: number | string;
    max?: number | string;
    step?: number;
    rows?: number;
    cols?: number;
    filetypes?: string;
    limit?: string;
    exclusive?: boolean;
    includeBlank?: boolean;
    quizPairs?: Array<{ question: string; answer: string }>;
    acceptanceText?: string;
  }
): string {
  if (type === 'group') {
    const groupName = name || 'group-custom';
    return `[group ${groupName}]\n  <!-- Insert fields inside this conditional group -->\n[/group]`;
  }

  const typeStr = isRequired ? `${type}*` : type;
  const parts: string[] = [typeStr];

  if (type !== 'submit') {
    parts.push(name || 'field-name');
  }

  if (options.idAttr) {
    parts.push(`id:${options.idAttr}`);
  }

  if (options.classes) {
    const clsList = options.classes.split(' ').map(c => c.trim()).filter(Boolean);
    clsList.forEach(c => parts.push(`class:${c}`));
  }

  if (options.includeBlank && type === 'select') {
    parts.push('include_blank');
  }

  if (options.exclusive && type === 'checkbox') {
    parts.push('exclusive');
  }

  if (options.min !== undefined && options.min !== '') {
    parts.push(`min:${options.min}`);
  }
  if (options.max !== undefined && options.max !== '') {
    parts.push(`max:${options.max}`);
  }
  if (options.step !== undefined) {
    parts.push(`step:${options.step}`);
  }

  if (options.rows && options.cols && type === 'textarea') {
    parts.push(`${options.cols}x${options.rows}`);
  }

  if (options.filetypes && type === 'file') {
    parts.push(`filetypes:${options.filetypes}`);
  }
  if (options.limit && type === 'file') {
    parts.push(`limit:${options.limit}`);
  }

  if (options.placeholder) {
    parts.push(`placeholder "${options.placeholder}"`);
  }

  if (type === 'submit') {
    const val = options.defaultValue || 'Submit';
    return `[submit "${val}"]`;
  }

  if (options.values && options.values.length > 0) {
    options.values.forEach(v => {
      if (v.trim()) {
        parts.push(`"${v.trim()}"`);
      }
    });
  }

  if (type === 'quiz' && options.quizPairs && options.quizPairs.length > 0) {
    options.quizPairs.forEach(p => {
      if (p.question && p.answer) {
        parts.push(`"${p.question}|${p.answer}"`);
      }
    });
  }

  const generated = `[${parts.join(' ')}]`;

  if (type === 'acceptance' && options.acceptanceText) {
    return `[${parts.join(' ')}] ${options.acceptanceText} [/acceptance]`;
  }

  return generated;
}

export interface FormLayoutBlock {
  id: string;
  type: 'field' | 'acceptance' | 'submit' | 'heading' | 'html' | 'group';
  label?: string;
  helpText?: string;
  tag?: ParsedTag;
  headingLevel?: number;
  htmlContent?: string;
  groupName?: string;
  groupBlocks?: FormLayoutBlock[];
}

export function formatFieldNameAsLabel(name: string): string {
  if (!name) return '';
  return name
    .replace(/^your-/, '')
    .replace(/^applicant-/, '')
    .replace(/^survey-/, '')
    .replace(/^group-/, '')
    .replace(/[-_]/g, ' ')
    .replace(/\b\w/g, char => char.toUpperCase())
    .trim();
}

function cleanHtmlTags(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<\/?(p|div|span|strong|em|small|label|fieldset|legend|table|tr|td|th|tbody|thead)[^>]*>/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface ParsedFormTemplateResult {
  blocks: FormLayoutBlock[];
  styles: string[];
  scripts: string[];
}

export function extractFormStylesAndScripts(rawContent: string): {
  styles: string[];
  scripts: string[];
  cleanContent: string;
} {
  if (!rawContent) {
    return { styles: [], scripts: [], cleanContent: '' };
  }

  const styles: string[] = [];
  const scripts: string[] = [];

  // Extract <style>...</style>
  const styleRegex = /<style\b[^>]*>([\s\S]*?)<\/style>/gi;
  let cleanContent = rawContent.replace(styleRegex, (_match, css) => {
    if (css && css.trim()) {
      styles.push(css.trim());
    }
    return '';
  });

  // Extract <script>...</script>
  const scriptRegex = /<script\b[^>]*>([\s\S]*?)<\/script>/gi;
  cleanContent = cleanContent.replace(scriptRegex, (_match, js) => {
    if (js && js.trim()) {
      scripts.push(js.trim());
    }
    return '';
  });

  return { styles, scripts, cleanContent };
}

/**
 * Intelligent Form Template Parser:
 * Takes Contact Form 7 markup (which can contain mix of HTML labels, divs, grid columns,
 * conditional [group group-name]...[/group] blocks, style/script tags, shortcode tags like
 * [text* your-name], [acceptance], [submit], etc.) and parses it into realistic,
 * fully rendered UI blocks without any raw code residue.
 */
export function parseFormTemplateToBlocks(content: string, inheritedGroupName?: string): FormLayoutBlock[] {
  if (!content || !content.trim()) return [];

  // 0. Extract and strip <style> and <script> tags so their code is not treated as visible text
  const { cleanContent } = extractFormStylesAndScripts(content);
  if (!cleanContent || !cleanContent.trim()) return [];

  const blocks: FormLayoutBlock[] = [];
  let blockCounter = 0;

  // 1. Process and protect paired [group name] ... [/group] conditional containers
  const groupRegex = /\[group\*?\s+([a-zA-Z0-9_-]+)[^\]]*\]([\s\S]*?)\[\/group\]/gi;
  const groupMap = new Map<string, { groupName: string; innerText: string }>();
  let groupIdx = 0;

  let processedContent = cleanContent.replace(groupRegex, (_fullMatch, gName, innerContent) => {
    const key = `__CF7_GROUP_CONTAINER_${groupIdx++}__`;
    groupMap.set(key, { groupName: gName.trim(), innerText: innerContent });
    return `\n${key}\n`;
  });

  // Also match HTML groups: <div class="wpcf7cf-group" data-id="group-name">...</div> or <div id="group-name" class="wpcf7-conditional-group">...</div>
  const htmlGroupRegex = /<div\b[^>]*?(?:class="[^"]*wpcf7cf-group[^"]*"[^>]*?data-id="([^"]+)"|data-id="([^"]+)"[^>]*?class="[^"]*wpcf7cf-group[^"]*"|id="(group-[a-zA-Z0-9_-]+)")[^>]*>([\s\S]*?)<\/div>/gi;
  processedContent = processedContent.replace(htmlGroupRegex, (_fullMatch, gId1, gId2, gId3, innerContent) => {
    const gName = (gId1 || gId2 || gId3 || 'group-' + groupIdx).trim();
    const key = `__CF7_GROUP_CONTAINER_${groupIdx++}__`;
    groupMap.set(key, { groupName: gName, innerText: innerContent });
    return `\n${key}\n`;
  });

  // 2. Process and protect paired acceptance shortcodes [acceptance your-consent] text [/acceptance]
  const pairedRegex = /\[acceptance\*?\s+([^\]]+)\]([\s\S]*?)\[\/acceptance\]/gi;
  const pairedMap = new Map<string, { tag: ParsedTag; text: string }>();
  let pairedIdx = 0;

  processedContent = processedContent.replace(pairedRegex, (_fullMatch, tagArgs, insideText) => {
    const key = `__PAIRED_ACCEPTANCE_${pairedIdx++}__`;
    const parsedTag = parseSingleTag(`[acceptance ${tagArgs}]`, insideText.trim());
    if (parsedTag) {
      pairedMap.set(key, { tag: parsedTag, text: insideText.trim() });
    }
    return key;
  });

  // 3. Tokenize by top structural wrappers: group containers, <label...>, <div...>, <p...>, <h1-6...>, <hr>, <legend>, or standalone shortcodes
  const structuralRegex = /(__CF7_GROUP_CONTAINER_\d+__|__PAIRED_ACCEPTANCE_\d+__|<label\b[^>]*>[\s\S]*?<\/label>|<h([1-6])\b[^>]*>([\s\S]*?)<\/h\2>|<p\b[^>]*>[\s\S]*?<\/p>|<div\b[^>]*>[\s\S]*?<\/div>|<legend\b[^>]*>[\s\S]*?<\/legend>|<hr\s*\/?>|\[[a-zA-Z*_-]+[^\]]*\])/gi;

  let lastIndex = 0;
  let match: RegExpExecArray | null;

  const handleFragmentText = (rawText: string) => {
    if (!rawText || !rawText.trim()) return;

    // Check if there are shortcodes in this fragment
    const strayTags = extractAllFormTags(rawText);
    if (strayTags.length > 0) {
      let remaining = rawText;
      strayTags.forEach(tag => {
        if (tag.type === 'group') return; // skip group opening tags if stray

        const tagPos = remaining.indexOf(tag.raw);
        if (tagPos > 0) {
          const beforeText = cleanHtmlTags(remaining.substring(0, tagPos));
          if (beforeText) {
            if (tag.type === 'submit') {
              blocks.push({ id: `block-${blockCounter++}`, type: 'submit', tag, groupName: inheritedGroupName });
            } else if (tag.type === 'acceptance') {
              blocks.push({
                id: `block-${blockCounter++}`,
                type: 'acceptance',
                tag,
                groupName: inheritedGroupName,
                htmlContent: tag.contentInside || beforeText || 'I agree to the terms and privacy policy.'
              });
            } else {
              blocks.push({
                id: `block-${blockCounter++}`,
                type: 'field',
                label: beforeText.replace(/:$/, ''),
                tag,
                groupName: inheritedGroupName
              });
            }
            remaining = remaining.substring(tagPos + tag.raw.length);
            return;
          }
        }

        if (tag.type === 'submit') {
          blocks.push({ id: `block-${blockCounter++}`, type: 'submit', tag, groupName: inheritedGroupName });
        } else if (tag.type === 'acceptance') {
          blocks.push({
            id: `block-${blockCounter++}`,
            type: 'acceptance',
            tag,
            groupName: inheritedGroupName,
            htmlContent: tag.contentInside || 'I agree to the terms and privacy policy.'
          });
        } else {
          blocks.push({
            id: `block-${blockCounter++}`,
            type: 'field',
            label: formatFieldNameAsLabel(tag.name),
            tag,
            groupName: inheritedGroupName
          });
        }
        remaining = remaining.substring(tagPos >= 0 ? tagPos + tag.raw.length : 0);
      });

      const remainingCleaned = cleanHtmlTags(remaining);
      if (remainingCleaned && !strayTags.some(t => remainingCleaned.includes(t.raw))) {
        blocks.push({
          id: `block-${blockCounter++}`,
          type: 'html',
          groupName: inheritedGroupName,
          htmlContent: remainingCleaned
        });
      }
    } else {
      const cleaned = cleanHtmlTags(rawText);
      // Filter out leftover group shortcode tokens or lone shortcodes
      if (cleaned && !cleaned.startsWith('[') && !cleaned.endsWith(']') && !cleaned.includes('[/group]')) {
        blocks.push({
          id: `block-${blockCounter++}`,
          type: 'html',
          groupName: inheritedGroupName,
          htmlContent: cleaned
        });
      }
    }
  };

  while ((match = structuralRegex.exec(processedContent)) !== null) {
    const textBetween = processedContent.substring(lastIndex, match.index);
    if (textBetween && textBetween.trim()) {
      handleFragmentText(textBetween);
    }

    lastIndex = structuralRegex.lastIndex;
    const fullBlock = match[0];

    // Handle Conditional Group Container
    if (fullBlock.startsWith('__CF7_GROUP_CONTAINER_')) {
      const groupData = groupMap.get(fullBlock);
      if (groupData) {
        const innerBlocks = parseFormTemplateToBlocks(groupData.innerText, groupData.groupName);
        blocks.push({
          id: `group-block-${blockCounter++}-${groupData.groupName}`,
          type: 'group',
          groupName: groupData.groupName,
          groupBlocks: innerBlocks,
        });
      }
      continue;
    }

    // Handle Paired Acceptance placeholder
    if (fullBlock.startsWith('__PAIRED_ACCEPTANCE_')) {
      const item = pairedMap.get(fullBlock);
      if (item) {
        blocks.push({
          id: `block-${blockCounter++}`,
          type: 'acceptance',
          tag: item.tag,
          groupName: inheritedGroupName,
          htmlContent: item.text || item.tag.contentInside || 'I agree to the terms and privacy policy.'
        });
      }
      continue;
    }

    // Handle Headings <h1-6>
    if (/^<h[1-6]/i.test(fullBlock)) {
      const levelMatch = fullBlock.match(/^<h([1-6])/i);
      const headingLevel = levelMatch ? parseInt(levelMatch[1], 10) : 3;
      const innerText = cleanHtmlTags(fullBlock);
      if (innerText) {
        blocks.push({
          id: `block-${blockCounter++}`,
          type: 'heading',
          headingLevel,
          groupName: inheritedGroupName,
          htmlContent: innerText
        });
      }
      continue;
    }

    // Handle <hr />
    if (/^<hr\s*\/?>/i.test(fullBlock)) {
      blocks.push({
        id: `block-${blockCounter++}`,
        type: 'html',
        groupName: inheritedGroupName,
        htmlContent: '<hr class="my-4 border-slate-200" />'
      });
      continue;
    }

    // Handle Containers (<label>, <p>, <div>, <legend>)
    if (/^<(label|p|div|legend)\b/i.test(fullBlock)) {
      // Check if container contains a group container placeholder
      let hasGroupPlaceholder = false;
      for (const [key, groupData] of groupMap.entries()) {
        if (fullBlock.includes(key)) {
          const innerBlocks = parseFormTemplateToBlocks(groupData.innerText, groupData.groupName);
          blocks.push({
            id: `group-block-${blockCounter++}-${groupData.groupName}`,
            type: 'group',
            groupName: groupData.groupName,
            groupBlocks: innerBlocks,
          });
          hasGroupPlaceholder = true;
          break;
        }
      }
      if (hasGroupPlaceholder) continue;

      const innerMatch = fullBlock.match(/^<(label|p|div|legend)\b[^>]*>([\s\S]*?)<\/\1>$/i);
      let inner = innerMatch ? innerMatch[2] : fullBlock;

      // Check if paired acceptance inside container
      for (const [key, item] of pairedMap.entries()) {
        if (inner.includes(key)) {
          blocks.push({
            id: `block-${blockCounter++}`,
            type: 'acceptance',
            tag: item.tag,
            groupName: inheritedGroupName,
            htmlContent: item.text || item.tag.contentInside || 'I agree to the terms and privacy policy.'
          });
          inner = inner.replace(key, '');
        }
      }

      const innerTags = extractAllFormTags(inner);
      if (innerTags.length > 0) {
        let workingInner = inner;
        innerTags.forEach(tag => {
          if (tag.type === 'group') return;
          if (tag.type === 'submit') {
            blocks.push({ id: `block-${blockCounter++}`, type: 'submit', tag, groupName: inheritedGroupName });
          } else if (tag.type === 'acceptance') {
            const rawWithoutTag = workingInner.replace(tag.raw, '');
            const consentText = tag.contentInside || cleanHtmlTags(rawWithoutTag) || 'I agree to the terms and privacy policy.';
            blocks.push({
              id: `block-${blockCounter++}`,
              type: 'acceptance',
              tag,
              groupName: inheritedGroupName,
              htmlContent: consentText
            });
          } else {
            const rawWithoutTag = workingInner.replace(tag.raw, '');
            let labelText = cleanHtmlTags(rawWithoutTag);
            labelText = labelText.replace(/:$/, '').trim();

            if (!labelText) {
              labelText = formatFieldNameAsLabel(tag.name);
            }

            blocks.push({
              id: `block-${blockCounter++}`,
              type: 'field',
              label: labelText,
              tag,
              groupName: inheritedGroupName
            });
          }
          workingInner = workingInner.replace(tag.raw, '');
        });
      } else {
        const cleaned = cleanHtmlTags(inner);
        if (cleaned && !cleaned.includes('[/group]')) {
          blocks.push({
            id: `block-${blockCounter++}`,
            type: 'html',
            groupName: inheritedGroupName,
            htmlContent: cleaned
          });
        }
      }
      continue;
    }

    // Handle Standalone shortcode tag e.g. [submit "Send"] or [text* your-name]
    if (fullBlock.startsWith('[')) {
      if (fullBlock === '[/group]' || fullBlock.startsWith('[group')) {
        continue; // ignore closing/opening if caught standalone
      }
      const singleTag = parseSingleTag(fullBlock);
      if (singleTag) {
        if (singleTag.type === 'submit') {
          blocks.push({ id: `block-${blockCounter++}`, type: 'submit', tag: singleTag, groupName: inheritedGroupName });
        } else if (singleTag.type === 'acceptance') {
          blocks.push({
            id: `block-${blockCounter++}`,
            type: 'acceptance',
            tag: singleTag,
            groupName: inheritedGroupName,
            htmlContent: singleTag.contentInside || 'I agree to the terms and privacy policy.'
          });
        } else if (singleTag.type !== 'group') {
          blocks.push({
            id: `block-${blockCounter++}`,
            type: 'field',
            label: formatFieldNameAsLabel(singleTag.name),
            tag: singleTag,
            groupName: inheritedGroupName
          });
        }
      }
    }
  }

  // Any remaining trailing text after the last match
  if (lastIndex < processedContent.length) {
    const trailing = processedContent.substring(lastIndex);
    if (trailing && trailing.trim()) {
      handleFragmentText(trailing);
    }
  }

  return blocks;
}
