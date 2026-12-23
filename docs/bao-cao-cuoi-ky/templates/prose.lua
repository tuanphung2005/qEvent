-- Convert Markdown bullet/numbered lists into prose paragraphs for the
-- qEvent reports, and use PNG versions of figures when a PNG twin exists
-- (DOCX writers embed PNG more reliably than SVG).
-- Keeps inline formatting, joins items with semicolons, and merges the
-- resulting sentence into a preceding lead-in paragraph ending with ":".

local function trim_trailing_punct(inlines)
  local out = {}
  for i, v in ipairs(inlines) do out[i] = v end
  while #out > 0 and out[#out].t == 'Space' do table.remove(out) end
  local last = out[#out]
  if last and last.t == 'Str' then
    local s = last.text:gsub('[%;%,%:%.]+$', '')
    if s == '' then table.remove(out) else out[#out] = pandoc.Str(s) end
  end
  return out
end

local function append_inlines(dst, src)
  for _, v in ipairs(src) do dst[#dst + 1] = v end
end

local function chunk_from_blocks(blocks)
  local chunks = {}
  for _, b in ipairs(blocks) do
    if b.t == 'Plain' or b.t == 'Para' then
      chunks[#chunks + 1] = trim_trailing_punct(b.content)
    elseif b.t == 'Div' then
      local nested = chunk_from_blocks(b.content)
      if #nested > 0 then chunks[#chunks + 1] = nested end
    elseif b.t == 'CodeBlock' then
      chunks[#chunks + 1] = { pandoc.Str(b.text) }
    elseif b.t == 'BlockQuote' then
      local nested = chunk_from_blocks(b.content)
      if #nested > 0 then chunks[#chunks + 1] = nested end
    end
  end
  local joined = {}
  for i, chunk in ipairs(chunks) do
    if i > 1 then
      joined[#joined + 1] = pandoc.Str(';')
      joined[#joined + 1] = pandoc.Space()
    end
    append_inlines(joined, chunk)
  end
  return joined
end

local function flatten_list(items)
  local out = {}
  for _, item in ipairs(items) do
    local chunk = chunk_from_blocks(item)
    if #chunk > 0 then
      if #out > 0 then
        out[#out + 1] = pandoc.Str(';')
        out[#out + 1] = pandoc.Space()
      end
      append_inlines(out, chunk)
    end
  end
  out[#out + 1] = pandoc.Str('.')
  return out
end

function BulletList(el)
  return pandoc.Div({ pandoc.Para(flatten_list(el.content)) }, pandoc.Attr('', { 'prose-list' }))
end

function OrderedList(el)
  return pandoc.Div({ pandoc.Para(flatten_list(el.content)) }, pandoc.Attr('', { 'prose-list' }))
end

function Blocks(blocks)
  local out = pandoc.Blocks{}
  for _, b in ipairs(blocks) do
    if b.t == 'Div' and b.classes:includes('prose-list') and #b.content == 1 and b.content[1].t == 'Para' then
      local para = b.content[1]
      local prev = out[#out]
      if prev and prev.t == 'Para' and pandoc.utils.stringify(prev):match(':%s*$') then
        local merged = {}
        append_inlines(merged, prev.content)
        merged[#merged + 1] = pandoc.Space()
        append_inlines(merged, para.content)
        out[#out] = pandoc.Para(merged)
      else
        out:insert(para)
      end
    else
      out:insert(b)
    end
  end
  return out
end

function Image(el)
  if el.src:match('%.svg$') then
    local png = el.src:gsub('%.svg$', '.png')
    local f = io.open(png, 'rb')
    if f then
      f:close()
      el.src = png
    end
  end
  return el
end
