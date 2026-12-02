#[mockall_double::double]
use dal::database_context::MyraDb;

use dal::{
    models::{
        base::TotalCount,
        connector_models::AddConnectorTransactionModel,
        counterparty_models::{
            AddTransactionCounterpartyModel, CounterpartyModel, TransactionCounterpartyModel,
        },
        transaction_models::{
            AddTransactionDescriptionModel, AddTransactionDividendModel,
            TransactionDescriptionModel, TransactionDividendModel,
        },
    },
    queries::{connector_queries, counterparty_queries, transaction_data_queries},
    query_params::paging_params::{PaginationMode, PagingParams},
};
use std::collections::HashMap;
use uuid::Uuid;

use crate::{
    dtos::paging_dto::{CursorPageOfResultsDto, PaginationModeDto},
    entities::transactions::{
        metadata::{MetadataField, MetadataKinds},
        transaction::Transaction,
    },
};

use super::ai_embedding_service::AiEmbeddingService;

pub struct TransactionMetadataService {
    db: MyraDb,
    embedding_service: AiEmbeddingService,
}

impl TransactionMetadataService {
    pub fn new(providers: &super::ServiceProviders) -> Self {
        Self {
            embedding_service: AiEmbeddingService::new(providers),
            db: providers.db.clone(),
        }
    }

    #[tracing::instrument(level = "debug", skip_all, fields(count = transactions.len()))]
    pub async fn write_metadata(&self, transactions: &mut [Transaction]) -> anyhow::Result<()> {
        self.write_transaction_descriptions(transactions).await?;
        self.write_transaction_dividends(transactions).await?;
        self.write_transaction_counterparties(transactions).await?;
        self.write_connector_links(transactions).await?;
        Ok(())
    }

    async fn write_connector_links(&self, transactions: &[Transaction]) -> anyhow::Result<()> {
        let models: Vec<AddConnectorTransactionModel> = transactions
            .iter()
            .filter_map(|transaction| {
                let link = transaction.connector_link()?;
                let transaction_id = transaction.get_transaction_id()?;
                Some(AddConnectorTransactionModel {
                    binding_id: link.binding_id,
                    transaction_id: Some(transaction_id),
                    external_id: link.external_id.clone(),
                    external_hash: link.external_hash.clone(),
                })
            })
            .collect();

        if !models.is_empty() {
            self.db
                .execute(connector_queries::insert_connector_transactions(&models))
                .await?;
        }
        Ok(())
    }

    pub async fn mark_connector_links_edited(
        &self,
        transaction_ids: &[Uuid],
    ) -> anyhow::Result<()> {
        if transaction_ids.is_empty() {
            return Ok(());
        }
        self.db
            .execute(connector_queries::mark_connector_transactions_edited(
                transaction_ids.to_vec(),
            ))
            .await?;
        Ok(())
    }

    #[tracing::instrument(level = "debug", skip_all, fields(user_id = %user_id))]
    pub async fn search_counterparties(
        &self,
        user_id: Uuid,
        search_query: Option<String>,
        pagination: PaginationModeDto,
    ) -> anyhow::Result<CursorPageOfResultsDto<String>> {
        let limit = pagination.page_size();
        let pagination = match pagination {
            PaginationModeDto::Offset { start, count } => PaginationMode::Offset(PagingParams {
                start,
                count: count + 1,
            }),
            other => other.into(),
        };
        let is_offset = matches!(pagination, PaginationMode::Offset(_));
        let query = counterparty_queries::search_counterparties(user_id, search_query, pagination);

        let (mut models, total_results) = if is_offset {
            let rows = self
                .db
                .fetch_all::<TotalCount<CounterpartyModel>>(query)
                .await?;
            let total = rows.first().map(|row| row.total_results);
            (rows.into_iter().map(|row| row.model).collect(), total)
        } else {
            (self.db.fetch_all::<CounterpartyModel>(query).await?, None)
        };

        let has_more = models.len() as u64 > limit;
        models.truncate(limit as usize);
        let next_cursor = if has_more {
            models.last().map(|model| model.id)
        } else {
            None
        };

        Ok(CursorPageOfResultsDto {
            results: models.into_iter().map(|model| model.name).collect(),
            has_more,
            next_cursor,
            total_results,
        })
    }

    #[tracing::instrument(level = "debug", skip_all, fields(count = transactions.len()))]
    pub async fn load_metadata(
        &self,
        transactions: &mut [Transaction],
        kinds: MetadataKinds,
    ) -> anyhow::Result<()> {
        if kinds.contains(MetadataKinds::DESCRIPTIONS) {
            self.load_transactions_descriptions(transactions).await?;
        }
        if kinds.contains(MetadataKinds::DIVIDENDS) {
            self.load_transactions_dividends(transactions).await?;
        }
        if kinds.contains(MetadataKinds::COUNTERPARTIES) {
            self.load_transactions_counterparties(transactions).await?;
        }
        Ok(())
    }

    #[tracing::instrument(level = "debug", skip_all, fields(transaction_id = tracing::field::Empty))]
    pub async fn update_metadata(
        &self,
        old_transaction: &Transaction,
        new_transaction: &mut Transaction,
    ) -> anyhow::Result<()> {
        let transaction_id = new_transaction
            .get_transaction_id()
            .expect("Transaction must have an id for update");
        tracing::Span::current().record("transaction_id", tracing::field::display(transaction_id));

        self.diff_descriptions(transaction_id, old_transaction, new_transaction)
            .await?;
        self.diff_dividends(transaction_id, old_transaction, new_transaction)
            .await?;
        self.diff_counterparties(transaction_id, old_transaction, new_transaction)
            .await?;

        self.mark_connector_links_edited(&[transaction_id]).await?;

        Ok(())
    }

    async fn diff_descriptions(
        &self,
        transaction_id: Uuid,
        old_transaction: &Transaction,
        new_transaction: &mut Transaction,
    ) -> anyhow::Result<()> {
        let old_desc = old_transaction
            .get_metadata_fields()
            .into_iter()
            .find_map(|f| match f {
                MetadataField::Description(v) => Some(v),
                _ => None,
            })
            .flatten();

        let new_desc = new_transaction
            .get_metadata_fields()
            .into_iter()
            .find_map(|f| match f {
                MetadataField::Description(v) => Some(v),
                _ => None,
            })
            .flatten();

        match (old_desc, &new_desc) {
            (Some(old_val), Some(new_val)) => {
                if old_val != *new_val {
                    let query = transaction_data_queries::update_description(
                        transaction_id,
                        new_val.clone(),
                    );
                    self.db.execute(query).await?;
                    self.embedding_service
                        .enqueue_embed_transactions(
                            new_transaction.get_user_id(),
                            vec![(transaction_id, new_val.clone())],
                        )
                        .await?;
                }
            }
            (None, Some(new_val)) => {
                let query = transaction_data_queries::insert_descriptions(vec![
                    AddTransactionDescriptionModel {
                        transaction_id,
                        description: new_val.clone(),
                    },
                ]);
                self.db.execute(query).await?;
                self.embedding_service
                    .enqueue_embed_transactions(
                        new_transaction.get_user_id(),
                        vec![(transaction_id, new_val.clone())],
                    )
                    .await?;
            }
            (Some(_), None) => {
                let query = transaction_data_queries::delete_descriptions_by_transaction_ids(vec![
                    transaction_id,
                ]);
                self.db.execute(query).await?;
            }
            (None, None) => {}
        }

        if let Some(desc) = new_desc {
            new_transaction.set_metadata_fields(MetadataField::Description(Some(desc)));
        }

        Ok(())
    }

    async fn diff_dividends(
        &self,
        transaction_id: Uuid,
        old_transaction: &Transaction,
        new_transaction: &mut Transaction,
    ) -> anyhow::Result<()> {
        let old_div = old_transaction
            .get_metadata_fields()
            .into_iter()
            .find_map(|f| match f {
                MetadataField::Dividends(v) => Some(v),
                _ => None,
            })
            .flatten();

        let new_div = new_transaction
            .get_metadata_fields()
            .into_iter()
            .find_map(|f| match f {
                MetadataField::Dividends(v) => Some(v),
                _ => None,
            })
            .flatten();

        match (old_div, new_div) {
            (Some(old_asset_id), Some(new_asset_id)) => {
                if old_asset_id != new_asset_id {
                    let query =
                        transaction_data_queries::update_dividend(transaction_id, new_asset_id);
                    self.db.execute(query).await?;
                }
            }
            (None, Some(new_asset_id)) => {
                let query =
                    transaction_data_queries::insert_dividends(vec![AddTransactionDividendModel {
                        transaction_id,
                        source_asset_id: new_asset_id,
                    }]);
                self.db.execute(query).await?;
            }
            (Some(_), None) => {
                let query = transaction_data_queries::delete_dividends_by_transaction_ids(vec![
                    transaction_id,
                ]);
                self.db.execute(query).await?;
            }
            (None, None) => {}
        }

        if let Some(asset_id) = new_div {
            new_transaction.set_metadata_fields(MetadataField::Dividends(Some(asset_id)));
        }

        Ok(())
    }

    #[tracing::instrument(level = "debug", skip_all, fields(count = transactions.len()))]
    pub async fn write_transaction_descriptions(
        &self,
        transactions: &mut [Transaction],
    ) -> anyhow::Result<()> {
        let mut update_models: Vec<AddTransactionDescriptionModel> = Vec::new();

        transactions.iter().for_each(|transaction| {
            let transaction_id = transaction.get_transaction_id().unwrap();
            let metadata_fields = transaction.get_metadata_fields();

            for field in metadata_fields {
                if let MetadataField::Description(Some(description)) = field {
                    update_models.push(AddTransactionDescriptionModel {
                        transaction_id,
                        description,
                    });
                }
            }
        });

        if !update_models.is_empty() {
            let query = transaction_data_queries::insert_descriptions(update_models.clone());
            self.db.execute(query).await?;

            let mut by_user: HashMap<Uuid, Vec<(Uuid, String)>> = HashMap::new();
            for model in update_models {
                let transaction = transactions
                    .iter_mut()
                    .find(|x| x.get_transaction_id() == Some(model.transaction_id))
                    .unwrap();
                by_user
                    .entry(transaction.get_user_id())
                    .or_default()
                    .push((model.transaction_id, model.description.clone()));
                transaction
                    .set_metadata_fields(MetadataField::Description(Some(model.description)));
            }
            for (user_id, descriptions) in by_user {
                self.embedding_service
                    .enqueue_embed_transactions(user_id, descriptions)
                    .await?;
            }
        }

        Ok(())
    }

    async fn write_transaction_dividends(
        &self,
        transactions: &mut [Transaction],
    ) -> anyhow::Result<()> {
        let mut update_models: Vec<AddTransactionDividendModel> = Vec::new();

        transactions.iter().for_each(|transaction| {
            let transaction_id = transaction.get_transaction_id().unwrap();
            let metadata_fields = transaction.get_metadata_fields();

            for field in metadata_fields {
                if let MetadataField::Dividends(Some(source_asset_id)) = field {
                    update_models.push(AddTransactionDividendModel {
                        transaction_id,
                        source_asset_id,
                    });
                }
            }
        });

        if !update_models.is_empty() {
            let query = transaction_data_queries::insert_dividends(update_models.clone());
            self.db.execute(query).await?;

            update_models.into_iter().for_each(|model| {
                transactions
                    .iter_mut()
                    .find(|x| x.get_transaction_id() == Some(model.transaction_id))
                    .unwrap()
                    .set_metadata_fields(MetadataField::Dividends(Some(model.source_asset_id)));
            });
        }

        Ok(())
    }

    async fn load_transactions_dividends(
        &self,
        transactions: &mut [Transaction],
    ) -> anyhow::Result<()> {
        let transaction_ids: Vec<Uuid> = transactions
            .iter()
            .filter(|transaction| {
                transaction
                    .get_metadata_fields()
                    .iter()
                    .any(|field| matches!(field, MetadataField::Dividends(_)))
            })
            .map(|transaction| transaction.get_transaction_id().unwrap())
            .collect();

        if transaction_ids.is_empty() {
            return Ok(());
        }

        let query = transaction_data_queries::get_transactions_dividends(transaction_ids);
        let models = self.db.fetch_all::<TransactionDividendModel>(query).await?;

        let mut index = index_by_transaction_id(transactions);
        for model in models {
            if let Some(transaction) = index.get_mut(&model.transaction_id) {
                transaction
                    .set_metadata_fields(MetadataField::Dividends(Some(model.source_asset_id)));
            }
        }

        Ok(())
    }

    async fn load_transactions_descriptions(
        &self,
        transactions: &mut [Transaction],
    ) -> anyhow::Result<()> {
        let transaction_ids: Vec<Uuid> = transactions
            .iter()
            .filter(|transaction| {
                transaction
                    .get_metadata_fields()
                    .iter()
                    .any(|field| matches!(field, MetadataField::Description(_)))
            })
            .map(|transaction| transaction.get_transaction_id().unwrap())
            .collect();

        if transaction_ids.is_empty() {
            return Ok(());
        }

        let query = transaction_data_queries::get_transactions_description(transaction_ids);
        let models = self
            .db
            .fetch_all::<TransactionDescriptionModel>(query)
            .await?;

        let mut index = index_by_transaction_id(transactions);
        for model in models {
            if let Some(transaction) = index.get_mut(&model.transaction_id) {
                transaction
                    .set_metadata_fields(MetadataField::Description(Some(model.description)));
            }
        }

        Ok(())
    }

    async fn diff_counterparties(
        &self,
        transaction_id: Uuid,
        old_transaction: &Transaction,
        new_transaction: &mut Transaction,
    ) -> anyhow::Result<()> {
        let old_name = counterparty_of(old_transaction);
        let new_name = counterparty_of(new_transaction);

        match (old_name, new_name) {
            (old_name, Some(new_name)) if old_name.as_ref() != Some(&new_name) => {
                let mut stored = self
                    .link_counterparties(vec![AddTransactionCounterpartyModel {
                        transaction_id,
                        user_id: new_transaction.get_user_id(),
                        name: new_name,
                    }])
                    .await?;
                new_transaction.set_metadata_fields(MetadataField::Counterparty(
                    stored.remove(&transaction_id),
                ));
            }
            (Some(_), None) => {
                self.db
                    .execute(counterparty_queries::delete_transaction_counterparties(
                        vec![transaction_id],
                    ))
                    .await?;
            }
            _ => {}
        }

        Ok(())
    }

    async fn write_transaction_counterparties(
        &self,
        transactions: &mut [Transaction],
    ) -> anyhow::Result<()> {
        let links: Vec<AddTransactionCounterpartyModel> = transactions
            .iter()
            .filter_map(|transaction| {
                Some(AddTransactionCounterpartyModel {
                    transaction_id: transaction.get_transaction_id().unwrap(),
                    user_id: transaction.get_user_id(),
                    name: counterparty_of(transaction)?,
                })
            })
            .collect();

        if links.is_empty() {
            return Ok(());
        }

        let stored = self.link_counterparties(links).await?;
        let mut index = index_by_transaction_id(transactions);
        for (transaction_id, name) in stored {
            if let Some(transaction) = index.get_mut(&transaction_id) {
                transaction.set_metadata_fields(MetadataField::Counterparty(Some(name)));
            }
        }

        Ok(())
    }

    async fn link_counterparties(
        &self,
        links: Vec<AddTransactionCounterpartyModel>,
    ) -> anyhow::Result<HashMap<Uuid, String>> {
        let stored = self
            .db
            .fetch_all::<TransactionCounterpartyModel>(counterparty_queries::link_counterparties(
                links,
            ))
            .await?;
        Ok(stored
            .into_iter()
            .map(|model| (model.transaction_id, model.name))
            .collect())
    }

    async fn load_transactions_counterparties(
        &self,
        transactions: &mut [Transaction],
    ) -> anyhow::Result<()> {
        let transfers: Vec<&Transaction> = transactions
            .iter()
            .filter(|transaction| {
                transaction
                    .get_metadata_fields()
                    .iter()
                    .any(|field| matches!(field, MetadataField::Counterparty(_)))
            })
            .collect();
        let Some(user_id) = transfers
            .first()
            .map(|transaction| transaction.get_user_id())
        else {
            return Ok(());
        };
        let transaction_ids: Vec<Uuid> = transfers
            .iter()
            .map(|transaction| transaction.get_transaction_id().unwrap())
            .collect();

        let models = self
            .db
            .fetch_all::<TransactionCounterpartyModel>(
                counterparty_queries::get_transaction_counterparties(user_id, transaction_ids),
            )
            .await?;

        let mut index = index_by_transaction_id(transactions);
        for model in models {
            if let Some(transaction) = index.get_mut(&model.transaction_id) {
                transaction.set_metadata_fields(MetadataField::Counterparty(Some(model.name)));
            }
        }

        Ok(())
    }
}

fn counterparty_of(transaction: &Transaction) -> Option<String> {
    transaction
        .get_metadata_fields()
        .into_iter()
        .find_map(|f| match f {
            MetadataField::Counterparty(v) => v,
            _ => None,
        })
}

fn index_by_transaction_id(transactions: &mut [Transaction]) -> HashMap<Uuid, &mut Transaction> {
    transactions
        .iter_mut()
        .map(|transaction| (transaction.get_transaction_id().unwrap(), transaction))
        .collect()
}
