# Print the requested version's Markdown, including any nested headings.
/^##[[:space:]]/ {
  selected = ($0 == "## " version)
  if (selected) matches++
  next
}
selected && /^[[:space:]]*$/ {
  if (written) blanks++
  next
}
selected {
  for (i = 0; i < blanks; i++) print ""
  blanks = 0
  print
  written = 1
}
END {
  if (matches != 1 || !written) {
    print "Expected one non-empty CHANGELOG.md section headed ## " version > "/dev/stderr"
    exit 1
  }
}
