// The console object learner code sees. This source is evaluated inside
// QuickJS before the learner's program, in the same context. It formats
// values in the guest, with bounded depth, items and string length and
// cycle detection, and hands one finished line of text to the host through
// a single function that is then removed from the global object.
//
// It never calls learner-defined toString, toJSON or inspection hooks; it
// uses built-in functions captured before the learner's code runs. Learner
// getters and proxies can still run while values are read, but they run as
// guest code under the same deadline and memory limits.
//
// Format (documented in docs/product/EXECUTION.md):
//   strings at top level exactly as written; nested strings in double quotes,
//   shortened after 10,000 characters
//   numbers, booleans, null, undefined, bigint (1n), symbols as written
//   arrays [1, 2, 3]; objects { a: 1, b: "x" }; nesting deeper than 2 levels
//   as [Array] / [Object]; more than 100 items or 50 keys are summarised;
//   cycles as [Circular]; functions as [Function: name]; errors as Name: message

// maxEmitChars: each finished line is cut to this many characters before it
// crosses to the host, so the host never copies more than the output budget
// (plus one character, so a too-long line still counts as over the limit).
export function guestConsole(maxEmitChars) {
  return GUEST_CONSOLE_TEMPLATE.replace("__MAX_EMIT__", String(Math.max(1, Math.floor(maxEmitChars))));
}

const GUEST_CONSOLE_TEMPLATE = String.raw`(function (emit) {
  "use strict";
  var MAX_DEPTH = 2, MAX_ITEMS = 100, MAX_KEYS = 50, MAX_STRING = 10000, MAX_EMIT = __MAX_EMIT__;
  var objectToString = Object.prototype.toString;
  var keysOf = Object.keys;
  var isArray = Array.isArray;
  var objectIs = Object.is;
  var stringOf = String;
  var join = Array.prototype.join;
  var push = Array.prototype.push;
  var indexOf = Array.prototype.indexOf;
  var slice = String.prototype.slice;
  var replace = String.prototype.replace;
  var symbolToString = Symbol.prototype.toString;
  var dateToISO = Date.prototype.toISOString;
  var regexpToString = RegExp.prototype.toString;
  var call = Function.prototype.call;
  var apply = function (fn, self, args) { return call.call.apply(call, [fn, self].concat(args)); };

  function clip(s) { return s.length > MAX_STRING ? apply(slice, s, [0, MAX_STRING]) + "…" : s; }
  function quote(s) {
    s = clip(s);
    s = apply(replace, s, [/\\/g, "\\\\"]);
    s = apply(replace, s, [/"/g, "\\\""]);
    s = apply(replace, s, [/\n/g, "\\n"]);
    return "\"" + s + "\"";
  }
  function safeRead(object, key) { try { return object[key]; } catch (e) { return undefined; } }
  function primitive(v) {
    switch (typeof v) {
      case "number": return objectIs(v, -0) ? "-0" : stringOf(v);
      case "bigint": return stringOf(v) + "n";
      case "boolean": return v ? "true" : "false";
      case "undefined": return "undefined";
      case "symbol": return apply(symbolToString, v, []);
    }
    return v === null ? "null" : null;
  }
  function errorText(v) {
    var name = safeRead(v, "name"), message = safeRead(v, "message");
    name = typeof name === "string" ? name : "Error";
    return typeof message === "string" && message !== "" ? name + ": " + clip(message) : name;
  }
  function format(v, depth, seen) {
    // Top-level strings print exactly as written (the 64 KB output limit
    // applies); strings nested in arrays and objects are shortened.
    if (typeof v === "string") return depth === 0 ? v : quote(v);
    var p = primitive(v);
    if (p !== null) return p;
    if (typeof v === "function") {
      var fname = safeRead(v, "name");
      return "[Function: " + (typeof fname === "string" && fname ? fname : "(anonymous)") + "]";
    }
    if (apply(indexOf, seen, [v]) !== -1) return "[Circular]";
    var tag = apply(objectToString, v, []);
    if (tag === "[object Error]") return errorText(v);
    if (tag === "[object Date]") { try { return apply(dateToISO, v, []); } catch (e) { return "Invalid Date"; } }
    if (tag === "[object RegExp]") { try { return apply(regexpToString, v, []); } catch (e) { return "[RegExp]"; } }
    if (tag === "[object Map]" || tag === "[object Set]") return (tag === "[object Map]" ? "Map" : "Set") + " {…}";
    if (depth >= MAX_DEPTH) return isArray(v) ? "[Array]" : "[Object]";
    apply(push, seen, [v]);
    var parts = [], out;
    if (isArray(v)) {
      var n = v.length >>> 0;
      for (var i = 0; i < n && i < MAX_ITEMS; i++) apply(push, parts, [i in v ? format(safeRead(v, i), depth + 1, seen) : "<empty>"]);
      if (n > MAX_ITEMS) apply(push, parts, ["… " + (n - MAX_ITEMS) + " more items"]);
      out = "[" + apply(join, parts, [", "]) + "]";
    } else {
      var keys = keysOf(v);
      for (var j = 0; j < keys.length && j < MAX_KEYS; j++) {
        var key = keys[j];
        var label = /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(key) ? key : quote(key);
        apply(push, parts, [label + ": " + format(safeRead(v, key), depth + 1, seen)]);
      }
      if (keys.length > MAX_KEYS) apply(push, parts, ["… " + (keys.length - MAX_KEYS) + " more keys"]);
      out = parts.length ? "{ " + apply(join, parts, [", "]) + " }" : "{}";
    }
    seen.length = seen.length - 1;
    return out;
  }
  function writer(stream) {
    return function () {
      var parts = [];
      for (var i = 0; i < arguments.length; i++) apply(push, parts, [format(arguments[i], 0, [])]);
      var line = apply(join, parts, [" "]) + "\n";
      emit(stream, line.length > MAX_EMIT ? apply(slice, line, [0, MAX_EMIT]) : line);
    };
  }
  var console = {};
  var methods = { log: 1, info: 1, debug: 1, error: 2, warn: 2 };
  for (var name in methods) Object.defineProperty(console, name, { value: writer(methods[name]), enumerable: true });
  Object.defineProperty(globalThis, "console", { value: console, writable: true, configurable: true, enumerable: false });
})(globalThis.__iseecode_emit);
delete globalThis.__iseecode_emit;`;
