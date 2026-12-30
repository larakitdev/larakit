use laravel::db::Transaction;
use laravel::time::Timestamp;

/// The members and Ada, who signs in with "password".
pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("members", |table| {
            table.id();
            table.string("name");
            table.string("email").unique();
            table.string("password");
            table.remember_token();
            table.timestamps();
        })
        .await?;
    let password = laravel::hash::make("password").await?;
    laravel::db::table("members")
        .insert(
            laravel::db::Values::new()
                .set("name", "Ada Lovelace")
                .set("email", "ada@example.com")
                .set("password", password.as_ref().to_owned())
                .set("created_at", Timestamp::now())
                .set("updated_at", Timestamp::now()),
        )
        .await?;
    Ok(())
}
