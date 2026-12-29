#!/bin/zsh
# Build the site and rewrite absolute paths so _site/index.html works via file://
set -e
cd /Users/shiwonkim/Documents/GitHub/shiwonkim.github.io
export PATH="/opt/homebrew/opt/ruby@3.3/bin:$PATH"
bundle exec jekyll build 2>&1 | grep -v "warning\|You can add"
for f in _site/index.html _site/404.html; do
  sed -i '' -e 's#href="/assets/#href="assets/#g' -e 's#src="/assets/#src="assets/#g' -e 's#href="/uploads/#href="uploads/#g' -e 's#href="/publications/#href="publications/index.html#g' -e 's#href="/projects/#href="projects/index.html#g' "$f"
done
for f in _site/publications/index.html _site/projects/index.html; do
  sed -i '' -e 's#href="/assets/#href="../assets/#g' -e 's#src="/assets/#src="../assets/#g' -e 's#href="/uploads/#href="../uploads/#g' -e 's#href="/"#href="../index.html"#g' -e 's#href="/publications/"#href="../publications/index.html"#g' -e 's#href="/projects/"#href="../projects/index.html"#g' "$f"
done
echo "preview ready: file:///Users/shiwonkim/Documents/GitHub/shiwonkim.github.io/_site/index.html"
