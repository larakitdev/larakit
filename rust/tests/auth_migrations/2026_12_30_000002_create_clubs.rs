use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("clubs", |table| {
            table.id();
            table.string("name").unique();
            for key in ["member_id", "leader_id", "deputy_id", "guest_id"] {
                table.foreign_id(key).nullable();
            }
            table.json("seats").nullable();
        })
        .await?;
    tx.schema()
        .create("club_member", |table| {
            table.foreign_id("club_id");
            table.foreign_id("member_id");
        })
        .await
}
