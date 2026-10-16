#pragma once

#include <string>

// Result of running a program in the ISeeCode teaching language (the small
// language described in docs/language-spec). This is not C++, Python,
// JavaScript or C#.
struct RunResult {
    bool ok = false;

    std::string trace_jsonl;
    std::string stdout_text;
    std::string error_text;

    // "", "lex", "parse" or "runtime". Empty when ok is true.
    std::string error_phase;
    int error_line = 0;
    int error_col = 0;
};

// input_text supplies values for input(x), one integer per line.
RunResult run_source_to_trace(const std::string& source);
RunResult run_source_with_input(const std::string& source, const std::string& input_text);
