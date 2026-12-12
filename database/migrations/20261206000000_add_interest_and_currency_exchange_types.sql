INSERT INTO transaction_types (id, transaction_type_name)
VALUES (14, 'Interest'),
    (15, 'Currency Exchange')
ON CONFLICT (id) DO NOTHING;
SELECT setval('transaction_types_id_seq', (SELECT MAX(id) FROM transaction_types));

INSERT INTO transaction_categories (category, icon, category_type)
SELECT name, 'money_off', 3
FROM (VALUES ('Interest'), ('Currency Exchange')) AS new_categories(name)
WHERE NOT EXISTS (
    SELECT 1 FROM transaction_categories
    WHERE category = new_categories.name AND user_id IS NULL
);

INSERT INTO transaction_categories_static_mapping (enum_id, enum_index, category_mapping)
SELECT 2, mapping.enum_index, c.id
FROM (VALUES ('Interest', 13), ('Currency Exchange', 14)) AS mapping(name, enum_index)
JOIN transaction_categories c ON c.category = mapping.name AND c.user_id IS NULL
ON CONFLICT (enum_id, enum_index) DO NOTHING;
