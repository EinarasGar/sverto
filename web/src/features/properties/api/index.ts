export type { PropertiesView, Property } from "./properties"
export {
  buildPropertiesView,
  propertiesQueryOptions,
  usePropertiesSuspense,
} from "./properties"

export type {
  CreatePropertyVariables,
  PropertyLoanVariables,
  SetPropertyPurchaseDateVariables,
  UpdatePropertyVariables,
} from "./mutations"
export {
  useCreateProperty,
  useLinkPropertyLoan,
  useSetPropertyPurchaseDate,
  useUnlinkPropertyLoan,
  useUpdateProperty,
} from "./mutations"

export { propertyPurchaseQueryOptions } from "./purchase"
