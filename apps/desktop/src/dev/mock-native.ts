export function installMockNative({ scenario, language, onboardingDone, version, showLearningPath }: { scenario: string; language: string; onboardingDone: boolean; version: string; showLearningPath?: boolean }) {
      if (!sessionStorage.getItem("vibehub.fixture.seeded") && !localStorage.getItem("vibehub.settings.v1"))
        localStorage.setItem(
          "vibehub.settings.v1",
          JSON.stringify({
            language,
            themeFamily: "graphite",
            themeMode: "light",
            accent: "auto",
            onboardingDone,
            showLearningPath,
            launchModeByApp: {},
          }),
        );
      sessionStorage.setItem("vibehub.fixture.seeded", "1");
      const initialProfiles = [
        {
          id: "local",
          name: "Local route",
          mode: "http",
          host: "127.0.0.1",
          port: 10808,
        },
      ];
      const state: any = {
        scenario,
        calls: [],
        profiles: initialProfiles,
        config: {
          globalProfileId: "",
          requireProxy: scenario === "required",
          perApp: {},
        },
        connections: [
          {
            id: "connection-local",
            name: "Local Ollama",
            providerId: "ollama",
            baseUrl: "http://127.0.0.1:11434/v1",
            modelId: "qwen2.5-coder:7b",
            hasKey: false,
          },
        ],
        legacy: ["openrouter"],
        launchStates: {
          zcode: {
            phase: scenario === "running" ? "running" : "idle",
            rtl: false,
          },
        },
        clearAttempts: 0,
        modelSnapshots: {},
        installs: new Set<string>(),
        installedModels: {} as Record<string, string[]>,
        claudeAccounts: [] as any[],
      };
      const modelFixture = scenario === 'model-discovery';
      if (modelFixture) {
        state.connections = JSON.parse(sessionStorage.getItem('vibehub.fixture.connections') ?? 'null') ?? state.connections;
        state.modelSnapshots = JSON.parse(sessionStorage.getItem('vibehub.fixture.modelSnapshots') ?? '{}');
      }
      (window as any).__mock = state;
      (window as any).__TAURI_INTERNALS__ = {
        invoke: async (cmd: string, args: any = {}) => {
          state.calls.push({ cmd, args });
          if (state.scenario === "pending-proxy" && cmd === "proxy_config") {
            await new Promise(() => {});
          }
          if (
            (state.scenario === "failed" &&
              ["detect_apps", "detect_editors", "rtl_components"].includes(
                cmd,
              )) ||
            (state.scenario === "partial" && cmd === "rtl_components") ||
            (state.scenario === "stateError" && ["launch_state", "launch_states"].includes(cmd))
          )
            throw Error("Simulated native failure");
          switch (cmd) {
            case "open_installed_apps": return;
            case "codex_accounts":
              if (scenario === 'codex-expired-account') {
                if (args.action === 'login') state.loginPending = true;
                if (args.action === 'cancel') state.loginPending = false;
                return {
                  cliReady: true, loginPending: !!state.loginPending, settings: { enabled: false, threshold: 1 },
                  accounts: [{ id: 'account-expired', name: 'Work', email: 'work@example.invalid', errorCode: 'loginRequired', errorAt: 1795676207, windows: [] }],
                };
              }
              if (scenario === 'codex-login-pending') {
                if (args.action === 'cancel') state.loginCancelled = true;
                return { cliReady: true, loginPending: !state.loginCancelled, settings: { enabled: false, threshold: 1 }, accounts: [] };
              }
              if (args.action === 'list') return { nativePreview: true, settings: { enabled: false, threshold: 1 }, accounts: [] };
              throw new Error('accounts:browserPreview');
            case "claude_accounts":
              // The preview has no access to ~/.claude or the Windows vault.
              if (scenario === 'model-discovery') {
                if (args.action === 'importConnection') {
                  const p = args.payload;
                  if (state.claudeAccounts.length >= 16) throw Error('accounts:tooMany');
                  const id = `claude-${p.connectionId}-${p.modelId}`;
                  if (!state.claudeAccounts.some((item: any) => item.id === id)) state.claudeAccounts.push({ id, name: p.name, model: p.modelId, connectionId: p.connectionId, active: false, label: p.modelId, updatedAt: null });
                }
                if (args.action === 'delete' || args.action === 'removeConnectionModel') state.claudeAccounts = state.claudeAccounts.filter((item: any) => item.id !== args.payload.id);
                if (args.action === 'apply') state.claudeAccounts.forEach((item: any) => { item.active = item.id === args.payload.id; });
              }
              return {
                app: 'claude-code',
                accounts: structuredClone(state.claudeAccounts),
                activeId: null,
                notice: null,
                configured: false,
                current: null,
                settingsPath: null,
                nativePreview: scenario !== 'model-discovery',
              };
            case "app_accounts":
              // The preview cannot read a real session file or reach the Windows vault.
              return {
                app: args.appId,
                accounts: [],
                activeId: null,
                notice: null,
                running: false,
                filesPresent: false,
                sessionChanged: false,
                sessionPath: '',
                managedFiles: [],
                backupCount: 0,
                lastBackupAt: null,
                nativePreview: true,
              };
            case "app_quota":
              // The preview cannot reach a running app; it shows fixture counters.
              {
                const now = Math.floor(Date.now() / 1000);
                const apps = [
                  {
                    appId: 'qoder',
                    status: 'ok',
                    used: 1618,
                    total: 2400,
                    remaining: 782,
                    percent: 67,
                    unit: 'credits',
                    plan: null,
                    resetsAt: now + 3600,
                    checkedAt: now,
                    claim: { available: true, claimed: false, points: null, dayNo: null },
                    error: null,
                  },
                  {
                    appId: 'minimax-code',
                    status: 'appNotRunning',
                    used: null,
                    total: null,
                    remaining: null,
                    percent: null,
                    unit: 'credits',
                    plan: null,
                    resetsAt: null,
                    checkedAt: null,
                    claim: { available: false, claimed: null, points: null, dayNo: null },
                    error: 'appNotRunning',
                  },
                ];
                return {
                  nativePreview: false,
                  apps,
                  ...(args.action === 'claim'
                    ? { claim: { appId: args.payload?.appId ?? 'qoder', ok: true, error: null, points: 100, dayNo: null } }
                    : {}),
                };
              }
            case "toolchain_status":
              // Preview values: the browser has no PATH or Program Files to inspect.
              return { repowise: { installed: true, version: '0.45.0' }, browsers: { edge: true, chrome: false }, plugins: { superpowers: true }, skills: { hindsight: true, dsh: true, ponytail: true, uiuxProMax: true, unslop: true, stageshow: true } };
            case "plugin:updater|check":
              return scenario==='new-release'?{rid:102,version:'9.0.0',currentVersion:version,body:'Release notes',rawJson:{}}:null;
            case "app_version":
              return version;
            case "detect_apps":
              return state.scenario === "empty"
                ? []
                : [
                    {
                      id: "zcode",
                      installed: true,
                      path: "C:/Fixtures/ZCode.exe",
                      version: "1.0",
                      via: "fixture",
                    },
                    { id: "qoder", installed: false, via: "fixture" },
                    ...(state.scenario !== "empty" ? [{id:"minimax-code",installed:true,path:"C:/Fixtures/MiniMax Code.exe",via:"fixture"}] : []),
                    ...(state.scenario === "antigravity" ? [{id:"antigravity",installed:true,path:"C:/Fixtures/Antigravity.exe",via:"fixture"}] : []),
                    ...(state.scenario === "antigravity" ? [{id:"claude-code",installed:true,path:"C:/Fixtures/claude.cmd",via:"legacy-cache"}] : []),
                    ...(['ide-cli', 'persian-missing', 'persian-old'].includes(state.scenario) ? [
                      {id:"antigravity-ide",installed:true,path:"C:/Fixtures/Antigravity IDE.exe",via:"fixture"},
                      {id:"claude-code",installed:true,path:"C:/Fixtures/claude.cmd",via:"fixture"},
                      {id:"claude-desktop",installed:true,path:"C:/Fixtures/AnthropicClaude/Claude.exe",via:"fixture"},
                    ] : []),
                  ];
            case "detect_editors":
              return state.scenario === "antigravity"
                ? [
                    {id:"antigravity-ide",name:"Antigravity IDE",installed:true,path:"C:/Fixtures/Antigravity IDE.exe",version:"2.5.5",via:"standard-path"},
                    {id:"antigravity",name:"Antigravity IDE",installed:true,path:"C:/Fixtures/Antigravity IDE.exe",version:"2.5.5",via:"legacy-editor-cache"},
                  ]
                : [];
            case "claude_persian_terminal":
              return {ok:true, installed:state.scenario !== 'persian-missing', opened:args.open === true, claudeStarted:false, proxyRoutingVerified:false, quickInputAvailable:state.scenario !== 'persian-old', version:state.scenario === 'persian-old' ? '1.1.4' : '1.1.6', command:"& 'C:/Fixtures/claude.cmd'", cwd:args.cwd ?? 'C:/Projects'};
            case "rtl_setup":
              return { ok: true, shortcut: "C:/Fixtures/RTL.lnk" };
            case "rtl_components":
              return [
                { id: "zcode", available: state.scenario !== "missing", configured: true },
                { id: "qoder", available: true, configured: true },
                { id: "deepseek-harness", available: true, configured: true },
                { id: "antigravity", available: true, configured: true },
                { id: "minimax-code", available: state.scenario !== "missing", configured: true },
              ];
            case "focus_editor":
              return { ok: true, id: args.editorId, rtl: false, detail: "Editor window activated" };
            case "launch_states":
              return Object.fromEntries(args.appIds.map((id: string) => [id, state.launchStates[id] ?? { phase: "idle" }]));
            case "launch_state":
              return state.launchStates[args.appId] ?? { phase: "idle" };
            case "plugin:dialog|open":
              return state.selectedFolder ?? null;
            case "app_path":
              return;
            case "launch_app":
              if (args.req.focus) return { ok: true, rtl: false, detail: 'Focused fixture window' };
              if (state.scenario === "launchFailed")
                throw Error("Launch failed");
              if (state.config.requireProxy && !state.config.globalProfileId)
                throw Error("Required proxy missing");
              state.launchStates[args.req.appId] = {
                phase: "running",
                rtl: args.req.rtl,
                since: "2026-10-27T00:00:00Z",
              };
              return {
                ok: true,
                rtl: args.req.rtl,
                detail: "Accepted fixture launch",
              };
            case "launch_editor":
              if (state.config.requireProxy)
                throw Error("Editor proxy not verified");
              state.launchStates[args.editorId] = {phase:"running",rtl:args.rtl,since:"fixture"};
              return {
                ok: true,
                id: args.editorId,
                pid: 1,
                detail: "Accepted",
              };
            case "proxy_list":
              return structuredClone(state.profiles);
            case "proxy_config":
              return structuredClone(state.config);
            case "proxy_set_config":
              state.config = structuredClone(args.cfg);
              return;
            case "proxy_save":
              state.profiles = state.profiles
                .filter((p: any) => p.id !== args.profile.id)
                .concat(args.profile);
              return structuredClone(state.profiles);
            case "proxy_delete":
              state.profiles = state.profiles.filter(
                (p: any) => p.id !== args.id,
              );
              return structuredClone(state.profiles);
            case "personal_prompts":
              return JSON.parse(localStorage.getItem('vibehub.fixture.prompts') || '[]');
            case "personal_prompt_change": {
              const key = 'vibehub.fixture.prompts';
              const prompts = JSON.parse(localStorage.getItem(key) || '[]');
              const change = args.change;
              const now = new Date().toISOString();
              const index = prompts.findIndex((item: { id: string }) => item.id === (change.prompt?.id ?? change.id));
              if (change.type === 'create') {
                if (index === -1) prompts.unshift({ ...change.prompt, createdAt: now, updatedAt: now });
              } else if (change.type === 'update') {
                if (index === -1) throw new Error('Prompt was removed');
                prompts[index] = { ...prompts[index], ...change.prompt, updatedAt: now };
              } else if (index !== -1) prompts.splice(index, 1);
              localStorage.setItem(key, JSON.stringify(prompts));
              return prompts;
            }
            case "provider_notes":
              return JSON.parse(sessionStorage.getItem('vibehub.fixture.notes') || '{}');
            case "provider_note_save": {
              const notes = JSON.parse(sessionStorage.getItem('vibehub.fixture.notes') || '{}');
              if (args.note.trim()) notes[args.target] = args.note; else delete notes[args.target];
              sessionStorage.setItem('vibehub.fixture.notes', JSON.stringify(notes));
              return notes;
            }
            case "provider_connection_preview_test":
              return { dnsResolved: true, httpResponse: true, authRequired: !!args.key, authValidated: !!args.key, modelResponded: true, httpStatus: 200 };
            case "provider_connections":
              return structuredClone(state.connections);
            case "provider_connection_cached_models":
              return structuredClone(state.modelSnapshots);
            case "provider_connection_preview_models":
            case "provider_connection_models": {
              if (state.failModelList) throw Error("Model list request returned HTTP 401");
              const models = Array.from({ length: 200 }, (_, index) => ({
                id: `fixture-${index}`,
                free: index % 3 === 0 ? true : index % 3 === 1 ? false : null,
              }));
              if (state.updatedModels) models[0] = { id: 'fixture-new', free: true };
              const result = { models, checkedAt: new Date().toISOString() };
              if (cmd === "provider_connection_models") {
                state.modelSnapshots[args.id] = result;
                if (modelFixture) sessionStorage.setItem('vibehub.fixture.modelSnapshots', JSON.stringify(state.modelSnapshots));
              }
              return result;
            }
            case "provider_connection_save":
              state.connections = state.connections
                .filter((c: any) => c.id !== args.connection.id)
                .concat(args.connection);
              if (modelFixture) sessionStorage.setItem('vibehub.fixture.connections', JSON.stringify(state.connections));
              return structuredClone(state.connections);
            case "provider_connection_delete":
              state.connections = state.connections.filter(
                (c: any) => c.id !== args.id,
              );
              return structuredClone(state.connections);
            case "provider_connection_installs":
            case "provider_connection_install":
            case "provider_connection_uninstall": {
              const connection = state.connections.find((c: any) => c.id === args.id);
              const targets = () => ({
                targets: [
                  { appId: "opencode", appName: "OpenCode", installed: state.installs.has(`opencode|${args.id}`), models: state.installedModels[args.id] ?? [], configPath: "C:/Users/demo/.config/opencode/opencode.jsonc", providerId: `vibehub-${args.id}` },
                  { appId: "chatgpt", appName: "Codex", installed: state.installs.has(`chatgpt|${args.id}`), models: state.installedModels[`chatgpt|${args.id}`] ?? [], configPath: "C:/Users/demo/.codex/config.toml", providerId: `vibehub-${args.id}` },
                ],
              });
              if (cmd === "provider_connection_installs") { const data = targets(); return { targets: args.appId ? data.targets.filter(target => target.appId === args.appId) : data.targets }; }
              if (!connection) throw Error("providerInstall:connectionInvalid");
              if (cmd === "provider_connection_install") {
                if (!connection.hasKey) throw Error("providerInstall:missingKey");
                state.installs.add(`${args.appId}|${args.id}`);
                if (args.appId === 'opencode') state.installedModels[args.id] = [...new Set([...(state.installedModels[args.id] ?? []), ...(args.models ?? [connection.modelId]).filter(Boolean)])] as string[];
                if (args.appId === 'chatgpt' && args.models) state.installedModels[`chatgpt|${args.id}`] = [...new Set([...(state.installedModels[`chatgpt|${args.id}`] ?? []), ...args.models])] as string[];
                const data = targets(); return { targets: data.targets.filter(target => target.appId === args.appId) };
              }
              if (args.appId === 'opencode' && args.modelId) {
                if (!(state.installedModels[args.id] ?? []).includes(args.modelId)) throw Error("providerInstall:notInstalled");
                state.installedModels[args.id] = state.installedModels[args.id].filter((id: string) => id !== args.modelId);
                return { ok: true };
              }
              if (args.appId === 'chatgpt' && args.modelId) {
                const key = `chatgpt|${args.id}`;
                if (!(state.installedModels[key] ?? []).includes(args.modelId)) throw Error("providerInstall:notInstalled");
                state.installedModels[key] = state.installedModels[key].filter((id: string) => id !== args.modelId);
                return { ok: true };
              }
              if (!state.installs.delete(`${args.appId}|${args.id}`)) throw Error("providerInstall:notInstalled");
              if (args.appId === 'opencode') delete state.installedModels[args.id];
              if (args.appId === 'chatgpt') delete state.installedModels[`chatgpt|${args.id}`];
              return { ok: true };
            }
            case "provider_connection_select_codex": return { ok: true };
            case "provider_credentials_inventory":
              return {
                connections: structuredClone(state.connections),
                legacyProviderIds: [...state.legacy],
              };
            case "provider_credentials_clear": {
              state.clearAttempts++;
              if (state.scenario === "bulkPartial" && state.clearAttempts === 1)
                return {
                  deletedConnectionIds: [],
                  deletedLegacyProviderIds: [],
                  failures: [
                    ...args.legacyProviderIds.map((id: string) => ({
                      kind: "legacy",
                      id,
                      errorKey: "vaultDeleteFailed",
                    })),
                    ...args.connectionIds.map((id: string) => ({
                      kind: "connection",
                      id,
                      errorKey: "legacyDeleteBlocked",
                    })),
                  ],
                };
              state.legacy = state.legacy.filter(
                (x: string) => !args.legacyProviderIds.includes(x),
              );
              state.connections = state.connections.filter(
                (c: any) => !args.connectionIds.includes(c.id),
              );
              return {
                deletedConnectionIds: args.connectionIds,
                deletedLegacyProviderIds: args.legacyProviderIds,
                failures: [],
              };
            }
            case "doctor_run":
              return [
                {
                  id: "git",
                  label: { en: "Git", fa: "گیت" },
                  status: "pass",
                  detail: "fixture",
                },
              ];
            case "plugin:notification|is_permission_granted":
              return false;
            case "tray_update":
              return null;
            default:
              throw Error("Unexpected mock command " + cmd);
          }
        },
      };
}
