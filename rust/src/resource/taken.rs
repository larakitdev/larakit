use std::pin::Pin;

use laravel::db::{self, DatabaseError};
use laravel::http::Request;
use laravel::model::Model;
use laravel::validation::InvalidInput;

use super::handlers::connection;
use super::{Field, Resource};
use crate::choice::Remote;
use crate::words::say;

/// [`taken_columns`] of one model.
pub(crate) type Taken =
    for<'a> fn(
        &'a laravel::Error,
    ) -> Pin<Box<dyn Future<Output = Option<Vec<String>>> + Send + 'a>>;

/// The columns of the unique index that a write broke, or none when the error is another one, or is of another table,
/// such as one that the application's own code writes to. PostgreSQL and MySQL name the index in the message, and
/// SQLite its columns.
pub(crate) async fn taken_columns<M: Model>(error: &laravel::Error) -> Option<Vec<String>> {
    if !db::is_unique_violation(error) {
        return None;
    }
    let said = error.downcast_ref::<DatabaseError>()?.to_string();
    let table = M::META.table;
    let indexes = connection::<M>().ok()?.schema().indexes(table).await.ok()?;
    let mut found = None;
    for index in indexes {
        if !index.unique && !index.primary || index.columns.is_empty() {
            continue;
        }
        let columns: Vec<_> = index
            .columns
            .iter()
            .map(|c| format!("{table}.{c}"))
            .collect();
        for name in [index.name, columns.join(", ")] {
            // MySQL's message has the value before the index, and a name may begin or end as another does.
            let Some(at) = said.rfind(&name).filter(|_| !name.is_empty()) else {
                continue;
            };
            let place = (at + name.len(), name.len());
            if found.as_ref().is_none_or(|(best, _)| place > *best) {
                found = Some((place, index.columns.clone()));
            }
        }
    }
    found.map(|(_, columns)| columns)
}

impl<M: Model> Resource<M> {
    /// Makes a value that a unique index has already an error of its field, as when the input's rules find it: without
    /// such a rule, or when two people save the same value at once, only the database can tell. The error is of the
    /// form when the visitor sees no field of the index. Any other error stays as it is.
    pub(super) async fn failed(
        &self,
        request: &Request,
        form: &'static str,
        error: laravel::Error,
    ) -> laravel::Error {
        let Some(columns) = taken_columns::<M>(&error).await else {
            return error;
        };
        let shown = self.fields.iter().filter(|f| f.form.seen(form, request));
        taken(request, &columns, shown.map(|f| f.key))
    }
}

/// Makes the error of a new option that could not be saved one of its fields, as `failed` does for a record. `remote`
/// is the select: one without a model can't tell a value that is taken from a mistake in another table, so its error
/// stays as it is. So does an error that the application gave a status of its own.
pub(super) async fn option_failed(
    request: &Request,
    remote: Option<&Remote>,
    fields: &[Field<()>],
    error: laravel::Error,
) -> laravel::Error {
    let Some(find) = remote.and_then(|r| r.taken) else {
        return error;
    };
    if !error.status().is_server_error() {
        return error;
    }
    match find(&error).await {
        Some(columns) => taken(request, &columns, fields.iter().map(|f| f.key)),
        None => error,
    }
}

/// Says that a value of the columns is in use, under each of the shown fields that has one, or else of the whole form.
fn taken(
    request: &Request,
    columns: &[String],
    shown: impl Iterator<Item = &'static str>,
) -> laravel::Error {
    let text = say(request, "server.taken");
    let mut wrong = InvalidInput::new();
    let mut any = false;
    for key in shown.filter(|key| columns.iter().any(|c| c == key)) {
        wrong = wrong.with(key, text.clone());
        any = true;
    }
    if !any {
        wrong = wrong.with("form", text);
    }
    wrong.into()
}
