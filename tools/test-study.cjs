/* Run with node tools/test-study.cjs after node build.js. No browser storage or network access. */
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const read = name => fs.readFileSync(path.join(__dirname, "..", name), "utf8");
const source = read("src/template.html");
const html = read("index.html");
assert(html === read("日本地形地圖_記憶版.html"));
assert(html.replace(/const TEST_MODE = [^;]+;/, "const TEST_MODE = true;") === read("日本地形地圖_初始版.html"));
for (const m of html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/gi)) new Function(m[1]);
function section(from, to) {
  const a = source.indexOf(from), b = source.indexOf(to, a + 1);
  assert(a >= 0 && b > a, from);
  return source.slice(a, b);
}
// Run the app's actual grading and filtering functions with a small UI stub.
const logic = [
  read("src/terrain.js"),
  section("const I18N =", "const TEST_MODE ="),
  section("const memStore =", "const cap ="),
  section("const ITEM =", "function rubySegs"),
  section("const T = (k", "if (!CATS.some"),
  section("const TYPE_ORDER", "const typeName"),
  section("function typeChoices", "function openPicker"),
  section("const quiz = {", "// 拖曳"),
  section("const quizWrong =", '$("qrSelect").onclick'),
  section("function askQuiz", '$("qSave").onclick'),
  section("function indexTerm", "function browse"),
  section("const areas = [", "function addSelection"),
  "const BY_ID = new Map(ITEM_LIST.map(it => [it.i,it]));",
  section("const intervals =", "function progressPage"),
  section("function quizPages(", "function renderQuizPages"),
  section("function askName()", "function markTarget"),
  "return {matchesFilters,quizPages,askName,indexTerm,indexMatch,ITEM_LIST,BY_ID,T,areas,areaMatch,quiz,writtenRight,typeChoices,quizRight,progress,cleanProgress,LS,logKey};"
].join("\n");
const nodes = {};
const $ = id => nodes[id] ??= {dataset:{}, hidden:true, focus(){}};
const state = {}, noop = ()=>{};
let exits = 0, retry;
const deps = { $, state, TEST_MODE:true, PREFS_OF:JSON.parse(read("src/data/prefs.json")),
  localStorage:{getItem:assert.fail,setItem:assert.fail}, closePicker:noop,renderQuizBar:noop,drawFeatures:noop,declutter:noop,
  exitQuiz:()=>exits++, startQuiz:(mode,ids)=>retry=ids };
const api = new Function(...Object.keys(deps), logic)(...Object.values(deps));
const {ITEM_LIST:items,BY_ID,T,areas,areaMatch,quiz,writtenRight,typeChoices,progress,cleanProgress,LS,logKey} = api;
assert.equal(BY_ID.size, items.length);
// Compare the UI filter with an independent union of prefecture codes.
const filter = (rs,cs,ls) => {
  const sets = [rs,cs,ls].map(keys=>new Set(keys));
  return items.filter(it=>api.matchesFilters(it,...sets));
};
const regions = areas.map((_,i)=>String(i)), cats = [...new Set(items.map(it=>it.cat.id))];
let checks = 0;
for (const rs of [[],...regions.map(r=>[r]),["0","1"],regions]) {
  const ps = new Set();
  for (const r of rs) for (let p=areas[r][0];p<=areas[r][1];p++) ps.add(p);
  for (const cs of [[],...cats.map(c=>[c]),["river","mountain"],cats]) {
    for (const ls of [[],["1"],["2"],["3"],["1","3"],["1","2","3"]]) {
      const expected = items.filter(it=>(!rs.length || deps.PREFS_OF[it.id].some(p=>ps.has(p)))
        && (!cs.length || cs.includes(it.cat.id)) && (!ls.length || ls.includes(String(it.lv))));
      assert.deepEqual(filter(rs,cs,ls).map(it=>it.i),expected.map(it=>it.i));
      checks++;
    }
  }
}
assert.equal(filter(["0"],["mountain","river"],[]).length,6);
for (const mode of ["name","write","type","place"]) {
  for (const n of [1,12,13,84,items.length]) {
    const ids = items.slice(0,n).map(it=>it.i);
    const mobile = api.quizPages(ids,mode,7);
    assert(mode==="place" ? mobile.length===1 : mobile.every(p=>p.length>0 && p.length<=7));
    assert.equal(new Set(mobile.flat()).size,n);
    const pages = api.quizPages(ids,mode);
    assert.deepEqual(pages.flat().sort((a,b)=>a-b),ids.sort((a,b)=>a-b));
    assert(mode==="place" ? pages.length===1 : pages.every(p=>p.length>0 && p.length<=12));
  }
  Object.assign(quiz,{on:true,mode,graded:false});
  assert.equal(api.askName(),["name","write"].includes(mode));
  quiz.graded=true;
  assert(!api.askName());
}
Object.assign(quiz,{on:false,mode:"name",graded:false});
for (const i of [426,437,438,440,539,583,584,587,588,592]) {
  const it = BY_ID.get(i);
  assert(it.detail[0].length>it.p.length,it.n);
  assert.equal(it.detail.length,1+(it.extra?.length||0));
  for (const ring of it.detail) assert(ring.length>=3 && ring.every(p=>p.length===2 && p.every(Number.isFinite)));
}
// A duplicate detail key silently overrides the first one in JavaScript.
for (const line of read("src/terrain.js").split("\n")) {
  assert((line.match(/,detail:/g)||[]).length <= 1,line.slice(0,50));
}
const span = (id,j) => {
  const xs = BY_ID.get(id).detail.flat().map(p=>p[j]);
  return Math.max(...xs)-Math.min(...xs);
};
assert(span(592,0)>.04 && span(592,0)<.05);
assert(span(539,1)>.22 && span(539,1)<.26);
assert(BY_ID.get(426).detail[0].every(([x,y])=>x>=145.19 && y<=43.64));
assert.equal(BY_ID.get(440).detail.length,2);
assert(!source.includes('id="viewSum"') && !source.includes('id="more"'));
assert(source.includes('qmWriteD: "根據位置填入對應地形名稱"'));
console.log("PASS",checks,"filter combinations, quiz paging, coastal data and labels");
for (let p=1; p<=47; p++) assert.equal(areas.filter(([a,b])=>a<=p&&p<=b).length,1);
for (const it of items) {
  for (const text of [it.n,it.zh,it.k,...(it.a||[])]) assert(api.indexMatch(it,api.indexTerm(text)),text);
  for (const text of [it.n,it.zh,it.k]) assert(writtenRight(it,text),it.n);
  for (const text of [""," ","、","×××","<b>"]) assert(!writtenRight(it,text));
  assert.equal(areas.some(a=>areaMatch(it,a)),deps.PREFS_OF[it.id].length>0,it.n);
  if (!it.t) continue;
  const opts=typeChoices(it);
  assert(opts.includes(it.t)); assert.equal(opts.length,it.cat.id==="lake"?5:13);
  for (state.lang of ["ja","zh"]) for(const k of opts) assert(T("type_"+k));
}
assert(writtenRight(BY_ID.get(13),"北アルプス"));
assert(!writtenRight(BY_ID.get(13),"飛驒"));
assert(!writtenRight(BY_ID.get(13),"飛驒高地"));
for(const bad of [null,42,{},[],[null,{},3,{i:1,mode:[]}],[{i:1,mode:"name",total:-1}]]) assert.equal(cleanProgress(bad).size,0);
const lakes=["洞爺湖","霞ヶ浦","琵琶湖"].map(n=>items.find(it=>it.n===n));
for(state.lang of ["ja","zh"]) for(const mode of ["type","write","name","place"]) {
  const ids=lakes.map(it=>it.id);
  const correct=it=>mode==="type"?it.t:mode==="write"?it.k:it.id;
  Object.assign(quiz,{on:true,graded:false,mode,ids,answers:new Map([[ids[0],correct(lakes[0])],[ids[1],"wrong"]])});
  const k=mode+":"+lakes[0].i, before=progress.get(k)?.total||0;
  $("qCheck").onclick();assert(!$("exitDlg").hidden);assert($("exitTitle").textContent.includes("1"));
  $("exitNo").onclick();assert(!quiz.graded);assert.equal(quiz.answers.size,2);
  $("qCheck").onclick();$("exitYes").onclick();assert.equal($("qrScore").textContent,"1 / 3");
  $("qCheck").onclick();$("exitYes").onclick();assert.equal(progress.get(k).total,before+1);
  assert(progress.get(k).due>progress.get(k).last);
  const miss=progress.get(mode+":"+lakes[1].i);assert.equal(miss.due,miss.last);
  $("qrRetry").onclick();assert.deepEqual(retry,ids.slice(1));
  quiz.graded=false;$("qExit").onclick();assert.equal($("exitYes").textContent,T("quizExit"));
  const prev=exits;$("exitYes").onclick();assert.equal(exits,prev+1);
  for(const it of lakes)quiz.answers.set(it.id,correct(it));
  $("qCheck").onclick();assert.equal($("qrScore").textContent,"3 / 3");assert($("exitDlg").hidden);
}
assert.equal(progress.size,12);
assert.deepEqual(cleanProgress(LS.get(logKey,[])),progress);
// Two ordinary tabs share one mock store. Initial mode above fails if it ever uses this store.
const store = new Map();
function makeTab(){
  const storage = {getItem:key=>store.get(key),setItem:(key,value)=>store.set(key,value)};
  const ui={}, byId=id=>ui[id]??={dataset:{},hidden:true,focus(){}};
  const setup = {...deps,TEST_MODE:false,localStorage:storage,$:byId};
  const a = new Function(...Object.keys(setup),logic)(...Object.values(setup));
  const id = lakes[0].id;
  function submit(answer) {
    Object.assign(a.quiz,{on:true,graded:false,mode:"write",review:true,ids:[id],answers:new Map([[id,answer]])});
    byId("qCheck").onclick();
    return byId("qrRetry").hidden;
  }
  return {submit,store:a.LS};
}
const first = makeTab(), second = makeTab();
assert.equal(first.submit("錯"),false);
assert.equal(second.submit("洞爺湖"),true);
assert.equal(first.store.get(logKey,[])[0].total,2);
first.store.set(logKey,[]);
second.submit("とうやこ");
assert.equal(first.store.get(logKey,[])[0].total,1);
assert.equal(first.store.get(logKey,[])[0].correct,1);
console.log("PASS",items.length,"items,",items.filter(it=>it.t).length,"typed features, 47 prefectures, 4 quiz modes x 2 languages");
