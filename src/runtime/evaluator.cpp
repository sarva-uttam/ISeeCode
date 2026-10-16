#include "runtime/evaluator.h"
#include <iostream>
#include <stdexcept>
#include <cstdio> 
#include <string>
#include <vector>

void Evaluator::set_error(RuntimeErrorCode code, const std::string& msg) {
  if (!err_) err_ = RuntimeError{code, msg, current_loc_};
}

bool Evaluator::count_step() {
  if (++steps_ > limits_.max_steps) {
    set_error(RuntimeErrorCode::LimitExceeded,
              "ExecutionLimitExceeded: the program ran more than " +
              std::to_string(limits_.max_steps) + " steps");
    return false;
  }
  return true;
}

void Evaluator::emit_simple(const std::string& type, Loc loc) {
  if (trace_ && trace_->enabled()) trace_->emit_event(type, loc, current_frame_);
}

void Evaluator::emit_error_event(const std::string& code, const std::string& message, Loc loc) {
  if (trace_ && trace_->enabled()) trace_->emit_error(code, message, loc, current_frame_);
}

bool Evaluator::declare_var(const std::string& name, const Value& v) {
  RuntimeError e{};
  if (frame_) {
    if (!frame_->declare(name, v, e)) { set_error(e.code, e.message); return false; }
    if (trace_ && trace_->enabled()) {

      auto ev = trace_->begin("VarDeclare", current_loc_, current_frame_);
      ev.field_string("name", name);
      ev.field_string("value", v.to_string());
      ev.end();
    }
    return true;
  }
  if (!global_.declare(name, v, e)) { set_error(e.code, e.message); return false; }
  if (trace_ && trace_->enabled()) {

    auto ev = trace_->begin("VarDeclare", current_loc_, current_frame_);
    ev.field_string("name", name);
    ev.field_string("value", v.to_string());
    ev.end();
  }
  return true;
}

bool Evaluator::assign_var(const std::string& name, const Value& v) {
  RuntimeError e{};
  Value oldv;
  bool had_old = false;

  if (frame_ && frame_->contains_local(name)) {
    RuntimeError e2{};
    if (!frame_->get_local(name, oldv, e2)) { set_error(e2.code, e2.message); return false; }
    had_old = true;
  } else if (global_.contains_local(name)) {
    RuntimeError e2{};
    if (!global_.get_local(name, oldv, e2)) { set_error(e2.code, e2.message); return false; }
    had_old = true;
  }
  
  Env* owner = nullptr;
  if (frame_ && frame_->contains_local(name)) {
    owner = frame_;
  } else if (global_.contains_local(name)) {
    owner = &global_;
  }

  if (owner) {
    if (!owner->assign_local(name, v, e)) { set_error(e.code, e.message); return false; }
    if (trace_ && trace_->enabled()) {
      auto ev = trace_->begin("VarWrite", current_loc_, current_frame_);
      ev.field_string("name", name);
      ev.field_string("old", oldv.to_string());
      ev.field_string("new", v.to_string());
      ev.end();
    }
    return true;
  }
  
  e = {RuntimeErrorCode::AssignToUndefined, "AssignToUndefined: '" + name + "'"};
  set_error(e.code, e.message);
  return false;
}

bool Evaluator::get_var(const std::string& name, Value& out) {
  RuntimeError e{};

  if (frame_ && frame_->contains_local(name)) {
    if (!frame_->get_local(name, out, e)) { set_error(e.code, e.message); return false; }
    if (trace_ && trace_->enabled()) {
      auto ev = trace_->begin("VarRead", current_loc_, current_frame_);
      ev.field_string("name", name);
      ev.field_string("value", out.to_string());
      ev.end();
    }
    return true;
  }

  if (!global_.get_local(name, out, e)) {
    set_error(e.code, e.message);
    return false;
  }
  if (trace_ && trace_->enabled()) {
    auto ev = trace_->begin("VarRead", current_loc_, current_frame_);
    ev.field_string("name", name);
    ev.field_string("value", out.to_string());
    ev.end();
  }
  return true;
}

bool Evaluator::exec_program(const Program& program) {
  err_.reset();
  steps_ = 0;
  call_depth_ = 0;
  output_bytes_ = 0;
  emit_simple("ProgramStart", Loc{1,1});

  functions_.clear();
  returning_ = false;
  return_value_ = Value::make_int(0);

  for (const auto& st : program.statements) {
    if (auto f = dynamic_cast<const FuncDecl*>(st.get())) {
      if (!exec_func_decl(f)) {
        if (err_) emit_error_event("RuntimeError", err_->message, err_->loc);
        return false;
      }
    }
  }

for (const auto& st : program.statements) {
    if (dynamic_cast<const FuncDecl*>(st.get())) {
        continue;
    }
    
    emit_simple("StepStart", st->loc);
    bool ok = exec_stmt(st.get());
    emit_simple("StepEnd", st->loc);


    if (!ok) {
      if (err_) emit_error_event("RuntimeError", err_->message, err_->loc);
      return false;
    }
  }

  emit_simple("ProgramEnd", Loc{1,1});
  return true;
}
bool Evaluator::exec_stmt(const Stmt* s) {
    current_loc_ = s ? s->loc : Loc{1,1};
    if (!count_step()) return false;

    if (auto p = dynamic_cast<const ReturnStmt*>(s)) {
        return exec_return(p);
    }
    if (auto p = dynamic_cast<const LetStmt*>(s)) {
        return exec_let(p);
    }
    if (auto p = dynamic_cast<const AssignStmt*>(s)) {
        return exec_assign(p);
    }
    if (auto p = dynamic_cast<const ExprStmt*>(s)) {
        return exec_exprstmt(p);
    }
    if (auto p = dynamic_cast<const PrintStmt*>(s)) {
        return exec_print(p);
    }
    if (auto p = dynamic_cast<const InputStmt*>(s)) {
        return exec_input(p);
    }
    if (auto p = dynamic_cast<const IfStmt*>(s)) {
        return exec_if(p);
    }
    if (auto p = dynamic_cast<const WhileStmt*>(s)) {
        return exec_while(p);
    }

    set_error(RuntimeErrorCode::Unsupported, "Runtime: statement kind not implemented yet");
    return false;
}

bool Evaluator::exec_func_decl(const FuncDecl* f) {
  if (functions_.find(f->name) != functions_.end()) {
    set_error(RuntimeErrorCode::RedeclareVariable,
              "Function redeclared: '" + f->name + "'");
    return false;
  }
  functions_[f->name] = f;
  return true;
}

bool Evaluator::exec_if(const IfStmt* s) {
  current_loc_ = s->loc;

  Value cond;
  if (!eval_expr(s->condition.get(), cond)) return false;

  if (trace_ && trace_->enabled()) {
    auto ev = trace_->begin("BranchDecision", s->loc, current_frame_);
    ev.field_bool("cond", cond.truthy());
    ev.field_string("taken", cond.truthy() ? "then" : "else");
    ev.end();
  }

  const auto& branch = cond.truthy() ? s->thenBranch : s->elseBranch;
  for (const auto& st : branch) {
    if (!exec_stmt(st.get())) return false;
    if (returning_) break;
  }
  return true;
}


bool Evaluator::exec_while(const WhileStmt* s) {
  current_loc_ = s->loc;

  int64_t iter = 0;

  while (true) {
    current_loc_ = s->loc;
    if (!count_step()) return false;

    Value cond;
    if (!eval_expr(s->condition.get(), cond)) return false;

    if (trace_ && trace_->enabled()) {
      auto ev = trace_->begin("LoopCheck", s->loc, current_frame_);
      ev.field_bool("cond", cond.truthy());
      ev.field_int("iter", iter);
      ev.end();
    }

    if (!cond.truthy()) {
      if (trace_ && trace_->enabled()) {
        auto ev = trace_->begin("LoopExit", s->loc, current_frame_);
        ev.field_int("iters", iter);
        ev.end();
      }
      break;
    }

    if (trace_ && trace_->enabled()) {
      auto ev = trace_->begin("LoopIterationStart", s->loc, current_frame_);
      ev.field_int("iter", iter);
      ev.end();
    }

    for (const auto& st : s->body) {
      if (!exec_stmt(st.get())) return false;
      if (returning_) break;
    }
    if (returning_) break;

    ++iter;
  }

  return true;
}


bool Evaluator::exec_let(const LetStmt* s) {

  Value v;
  if (!eval_expr(s->initializer.get(), v)) return false;
  return declare_var(s->name, v);
}

bool Evaluator::exec_assign(const AssignStmt* s) {
  Value v;
  if (!eval_expr(s->value.get(), v)) return false;
  return assign_var(s->name, v);
}

bool Evaluator::exec_exprstmt(const ExprStmt* s) {
  Value v;
  return eval_expr(s->expr.get(), v);
}

bool Evaluator::exec_print(const PrintStmt* s) {
  std::string text;
  for (const auto& item : s->items) {
    Value v;
    if (!eval_expr(item.get(), v)) return false;
    text += v.to_string();
  }

  output_bytes_ += text.size() + 1;
  if (output_bytes_ > limits_.max_output_bytes) {
    set_error(RuntimeErrorCode::LimitExceeded,
              "OutputLimitExceeded: the program printed more than " +
              std::to_string(limits_.max_output_bytes) + " bytes");
    return false;
  }

if (out_) {
    (*out_) << text << "\n";
    out_->flush();
}

if (trace_ && trace_->enabled()) {
    trace_->emit_print(text, current_loc_, current_frame_);
}
return true;
}

bool Evaluator::exec_input(const InputStmt* s) {
  if (input_pos_ >= input_lines_.size()) {
    set_error(RuntimeErrorCode::InputError,
              "InputError: input(" + s->name + ") needs a value, but no more input was provided");
    return false;
  }

  const std::string& raw = input_lines_[input_pos_++];
  std::size_t begin = raw.find_first_not_of(" \t\r");
  std::size_t end = raw.find_last_not_of(" \t\r");
  std::string text = begin == std::string::npos ? "" : raw.substr(begin, end - begin + 1);

  int64_t parsed = 0;
  std::size_t used = 0;
  bool ok = !text.empty();
  if (ok) {
    try {
      parsed = std::stoll(text, &used);
      ok = used == text.size();
    } catch (const std::exception&) {
      ok = false;
    }
  }
  if (!ok) {
    set_error(RuntimeErrorCode::InputError,
              "InputError: input(" + s->name + ") expected a whole number but got '" + text + "'");
    return false;
  }

  if (trace_ && trace_->enabled()) {
    auto ev = trace_->begin("Input", s->loc, current_frame_);
    ev.field_string("name", s->name);
    ev.field_string("value", std::to_string(parsed));
    ev.end();
  }
  return assign_var(s->name, Value::make_int(parsed));
}

bool Evaluator::eval_expr(const Expr* e, Value& out) {
  if (auto p = dynamic_cast<const IntExpr*>(e)) {
    out = Value::make_int(p->value);
    return true;
  }

  if (auto p = dynamic_cast<const BoolExpr*>(e)) {
    out = Value::make_bool(p->value);
    return true;
  }

  if (auto p = dynamic_cast<const StringExpr*>(e)) {
    out = Value::make_string(p->value);
    return true;
  }

  if (auto p = dynamic_cast<const CallExpr*>(e)) {
    return call_function(p, out);
  }
  if (auto p = dynamic_cast<const VarExpr*>(e)) {
    Value v;
    if (!get_var(p->name, v)) return false;
    out = v;
    return true;
  }
  if (auto p = dynamic_cast<const UnaryExpr*>(e)) return eval_unary(p, out);
  if (auto p = dynamic_cast<const BinaryExpr*>(e)) return eval_binary(p, out);

  set_error(RuntimeErrorCode::Unsupported, "Runtime: expression kind not implemented yet");
  return false;
}

bool Evaluator::eval_unary(const UnaryExpr* e, Value& out) {
  Value rhs;
  if (!eval_expr(e->operand.get(), rhs)) return false;

  if (e->op == "-") {
    if (!rhs.is_int()) {
      set_error(RuntimeErrorCode::TypeError, "TypeError: unary '-' expects int");
      return false;
    }
    out = Value::make_int(-rhs.i);
    return true;
  }

  if (e->op == "!") {
    out = Value::make_bool(!rhs.truthy());
    return true;
  }

  set_error(RuntimeErrorCode::Unsupported, "Unknown unary operator");
  return false;
}

bool Evaluator::eval_binary(const BinaryExpr* e, Value& out) {
  Value a, b;
  if (!eval_expr(e->left.get(), a)) return false;

  if (e->op == "&&") {
    if (!a.truthy()) {
      if (trace_ && trace_->enabled()) {
        auto ev = trace_->begin("ShortCircuit", e->loc, current_frame_);
        ev.field_string("op", "&&");
        ev.field_string("reason", "lhs_false");
        ev.end();
      }
      out = Value::make_bool(false);
      return true;
    }
  }

  if (e->op == "||") {
    if (a.truthy()) {

      if (trace_ && trace_->enabled()) {
        auto ev = trace_->begin("ShortCircuit", e->loc, current_frame_);
        ev.field_string("op", "||");
        ev.field_string("reason", "lhs_true");
        ev.end();
      }
      out = Value::make_bool(true);
      return true;
    }
  }

  if (!eval_expr(e->right.get(), b)) return false;

  // Left operand did not decide the result, so the right operand does.
  if (e->op == "&&" || e->op == "||") {
    out = Value::make_bool(b.truthy());
    return true;
  }

  auto require_ints = [&]() -> bool {
    if (!a.is_int() || !b.is_int()) {
      set_error(RuntimeErrorCode::TypeError, "TypeError: operator expects int operands");
      return false;
    }
    return true;
  };

  if (e->op == "+") { if (!require_ints()) return false; out = Value::make_int(a.i + b.i); return true; }
  if (e->op == "-") { if (!require_ints()) return false; out = Value::make_int(a.i - b.i); return true; }
  if (e->op == "*") { if (!require_ints()) return false; out = Value::make_int(a.i * b.i); return true; }

  if (e->op == "/") {
    if (!require_ints()) return false;
    if (b.i == 0) { set_error(RuntimeErrorCode::DivideByZero, "DivideByZero"); return false; }
    out = Value::make_int(a.i / b.i);
    return true;
  }

  if (e->op == "%") {
    if (!require_ints()) return false;
    if (b.i == 0) { set_error(RuntimeErrorCode::DivideByZero, "DivideByZero"); return false; }
    out = Value::make_int(a.i % b.i);
    return true;
  }

  if (e->op == "<")  { if (!require_ints()) return false; out = Value::make_bool(a.i < b.i); return true; }
  if (e->op == "<=") { if (!require_ints()) return false; out = Value::make_bool(a.i <= b.i); return true; }
  if (e->op == ">")  { if (!require_ints()) return false; out = Value::make_bool(a.i > b.i); return true; }
  if (e->op == ">=") { if (!require_ints()) return false; out = Value::make_bool(a.i >= b.i); return true; }

  if (e->op == "==") {
    if (a.type != b.type) { out = Value::make_bool(false); return true; }
    out = Value::make_bool(a.is_int() ? (a.i == b.i) : a.is_string() ? (a.s == b.s) : (a.b == b.b));
    return true;
  }
  if (e->op == "!=") {
    if (a.type != b.type) { out = Value::make_bool(true); return true; }
    out = Value::make_bool(a.is_int() ? (a.i != b.i) : a.is_string() ? (a.s != b.s) : (a.b != b.b));
    return true;
  }

  set_error(RuntimeErrorCode::Unsupported, "Unknown binary operator: " + e->op);
  return false;
}

bool Evaluator::call_function(const CallExpr* c, Value& out) {
  if (trace_ && trace_->enabled()) {
  auto e = trace_->begin("CallStart", c->loc, current_frame_);
  e.field_string("callee", c->callee);
  e.field_int("argc", (int64_t)c->args.size());
  e.end();
}

  auto it = functions_.find(c->callee);
  if (it == functions_.end()) {
    set_error(RuntimeErrorCode::UnknownFunction,
              "UnknownFunction: '" + c->callee + "'");
    return false;
  }
  const FuncDecl* f = it->second;

  if (c->args.size() != f->params.size()) {
    set_error(RuntimeErrorCode::ArityMismatch,
              "ArityMismatch: '" + c->callee + "'");
    return false;
  }

  std::vector<Value> argVals;
  argVals.reserve(c->args.size());
  for (size_t i = 0; i < c->args.size(); ++i) {
  Value v;
  if (!eval_expr(c->args[i].get(), v)) return false;
  argVals.push_back(v);

  if (trace_ && trace_->enabled()) {
    auto ev = trace_->begin("CallArg", c->loc, current_frame_);
    ev.field_int("index", (int64_t)i);
    ev.field_string("value", v.to_string());
    ev.end();
  }
}

  if (call_depth_ >= limits_.max_call_depth) {
    set_error(RuntimeErrorCode::LimitExceeded,
              "CallDepthExceeded: more than " + std::to_string(limits_.max_call_depth) +
              " nested calls (is a function calling itself forever?)");
    return false;
  }

  Env local;
  for (size_t i = 0; i < f->params.size(); ++i) {
    RuntimeError e{};
    if (!local.declare(f->params[i], argVals[i], e)) {
      set_error(e.code, e.message);
      return false;
    }
  }

  Env* saved_frame = frame_;
  Loc saved_loc = current_loc_;
  frame_ = &local;
  ++call_depth_;

  FrameInfo saved_trace_frame = current_frame_;
  current_frame_.name = c->callee;
  current_frame_.depth = saved_trace_frame.depth + 1;

  if (trace_ && trace_->enabled()) {
    auto ev = trace_->begin("CallEnter", c->loc, current_frame_);
    ev.field_string("callee", c->callee);
    ev.end();
  }

  bool saved_returning = returning_;
  Value saved_return_value = return_value_;
  returning_ = false;
  return_value_ = Value::make_int(0);

  auto restore_all = [&]() {
    --call_depth_;
    frame_ = saved_frame;
    current_loc_ = saved_loc;
    returning_ = saved_returning;
    return_value_ = saved_return_value;
    current_frame_ = saved_trace_frame;
  };

  for (const auto& st : f->body) {
    if (!exec_stmt(st.get())) { restore_all(); return false; }
    if (returning_) break;
  }

  Value result = returning_ ? return_value_ : Value::make_int(0);

  if (trace_ && trace_->enabled()) {
    auto ev = trace_->begin("Return", c->loc, current_frame_);
    ev.field_string("value", result.to_string());
    ev.end();
  }

  restore_all();

  out = result;
  return true;
}

bool Evaluator::exec_return(const ReturnStmt* s) {
  Value v = Value::make_int(0);
  if (s->value) {
    if (!eval_expr(s->value.get(), v)) return false;
  }
  returning_ = true;
  return_value_ = v;
  return true;
}