import assert from 'node:assert/strict';
import test from 'node:test';
import { home } from '../src/ccso.mjs';
import { brands, context } from '../src/layout.mjs';

test('CCSO renders shell-specific first-call instructions without a Key entry field', () => {
  for (const locale of ['zh-Hans','zh-Hant']) for (const catalog of ['preview','sluice']) {
    const html = home({...context({brand:brands.ccso,base:'/',assets:'/assets/',locale,route:'home'}),catalog});
    assert.match(html,/<label for="guide-setup-shell">[^<]+<\/label>/);
    assert.match(html,/<select id="guide-setup-shell" data-setup-shell disabled>/);
    assert.match(html,/<option value="posix"[^>]*>Bash \/ Zsh<\/option>/);
    assert.match(html,/<option value="powershell"[^>]*>PowerShell \(Windows\)<\/option>/);
    assert.match(html,/<div[^>]*data-setup-shell-panel="posix">[\s\S]*?<code id="guide-setup-command">[^<]*IFS= read -rs CCSO_API_KEY/);
    assert.match(html,/<div[^>]*data-setup-shell-panel="powershell" hidden>[\s\S]*?<code id="guide-setup-powershell">\$env:CCSO_API_KEY = [^<]*Read-Host[^<]*-AsSecureString[^<]*\.Password<\/code>/);
    const powerShellCopy = html.match(/<button[^>]+commandfor="guide-setup-powershell"[^>]*>/)?.[0];
    assert.ok(powerShellCopy);
    assert.match(powerShellCopy,/\bdisabled>/);
    assert.match(html,/<button[^>]*type="button" data-setup-open-python>/);
    assert.match(html,/<section data-python-run-shell="posix">[\s\S]*?export CCSO_API_KEY\npython3 ccso_example\.py<\/code>/);
    assert.match(html,/<section data-python-run-shell="powershell" hidden>[\s\S]*?py -3 ccso_example\.py<\/code>[\s\S]*?python ccso_example\.py<\/code>[\s\S]*?Remove-Item Env:CCSO_API_KEY<\/code>/);
    assert.doesNotMatch(html,/<input[^>]*CCSO_API_KEY|setx|ConvertFrom-SecureString/);
  }
});
