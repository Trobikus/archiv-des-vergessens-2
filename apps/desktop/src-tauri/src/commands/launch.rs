//! Launch handoff from the Grimoire Launcher. Token and player id arrive only through
//! the process environment (never an argument or a file). The webview picks them up
//! exactly once; afterwards the token lives only in the account check's memory.

use std::sync::Mutex;

use serde::Serialize;

const ENV_TOKEN: &str = "GRIMOIRE_GAME_TOKEN";
const ENV_PRODUCT: &str = "GRIMOIRE_PRODUCT_ID";
const ENV_PLAYER_ID: &str = "GRIMOIRE_PLAYER_ID";
const ENV_OFFLINE_UNTIL: &str = "GRIMOIRE_OFFLINE_UNTIL";
const ALL_VARS: [&str; 4] = [ENV_TOKEN, ENV_PRODUCT, ENV_PLAYER_ID, ENV_OFFLINE_UNTIL];

/// Raw values; the shape is validated in the webview (anything unusable counts as "not launched").
#[derive(Clone, Default, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct LaunchContext {
    pub token: Option<String>,
    pub product_id: Option<String>,
    pub player_id: Option<String>,
    pub offline_until: Option<String>,
}

// Debug never shows the token.
impl std::fmt::Debug for LaunchContext {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.debug_struct("LaunchContext")
            .field("token", &self.token.as_ref().map(|_| "<hidden>"))
            .field("product_id", &self.product_id)
            .field("player_id", &self.player_id)
            .field("offline_until", &self.offline_until)
            .finish()
    }
}

impl LaunchContext {
    /// Reads the four variables and removes them from the process environment so
    /// child processes do not inherit the token.
    pub fn take_from_env() -> Self {
        let ctx = Self::from_lookup(|name| std::env::var(name).ok());
        for name in ALL_VARS {
            std::env::remove_var(name);
        }
        ctx
    }

    fn from_lookup(get: impl Fn(&str) -> Option<String>) -> Self {
        Self {
            token: get(ENV_TOKEN),
            product_id: get(ENV_PRODUCT),
            player_id: get(ENV_PLAYER_ID),
            offline_until: get(ENV_OFFLINE_UNTIL),
        }
    }
}

pub struct LaunchState(Mutex<Option<LaunchContext>>);

impl LaunchState {
    pub fn new(ctx: LaunchContext) -> Self {
        Self(Mutex::new(Some(ctx)))
    }

    /// Hands the context out once; every later call gets an empty one.
    fn take(&self) -> LaunchContext {
        self.0
            .lock()
            .map(|mut guard| guard.take())
            .unwrap_or(None)
            .unwrap_or_default()
    }
}

#[tauri::command]
pub fn grimoire_launch_context(state: tauri::State<'_, LaunchState>) -> LaunchContext {
    state.take()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_the_four_variables() {
        let ctx = LaunchContext::from_lookup(|n| match n {
            ENV_TOKEN => Some("t".into()),
            ENV_PRODUCT => Some("grimoire.archiv-des-vergessens".into()),
            _ => None,
        });
        assert_eq!(ctx.token.as_deref(), Some("t"));
        assert_eq!(
            ctx.product_id.as_deref(),
            Some("grimoire.archiv-des-vergessens")
        );
        assert!(ctx.player_id.is_none() && ctx.offline_until.is_none());
    }

    #[test]
    fn context_is_handed_out_only_once() {
        let state = LaunchState::new(LaunchContext {
            token: Some("secret".into()),
            ..Default::default()
        });
        assert_eq!(state.take().token.as_deref(), Some("secret"));
        assert_eq!(state.take(), LaunchContext::default());
    }

    #[test]
    fn debug_hides_the_token() {
        let ctx = LaunchContext {
            token: Some("secret-token".into()),
            ..Default::default()
        };
        assert!(!format!("{ctx:?}").contains("secret-token"));
    }
}
