import type {
  KyselyPlugin,
  OperationNode,
  PluginTransformQueryArgs,
  PluginTransformResultArgs,
  QueryResult,
  RootOperationNode,
  UnknownRow,
  UpdateQueryNode,
} from "kysely";
import {
  ColumnNode,
  ColumnUpdateNode,
  OperationNodeTransformer,
  ValueNode,
} from "kysely";

class TriggerUpdatedAtTransformer extends OperationNodeTransformer {
  protected transformUpdateQuery(originalNode: UpdateQueryNode) {
    const node: UpdateQueryNode = super.transformUpdateQuery(originalNode);

    const tableNode = node.table;
    if (!tableNode) {
      throw new TriggerUpdatedAtError("Can't find table node", node);
    }

    const updatedAtColumnRef = ColumnNode.create("updated_at");

    if (!node.updates) {
      return node;
    }

    return {
      ...node,
      updates: [
        ...node.updates,
        ColumnUpdateNode.create(
          updatedAtColumnRef,
          ValueNode.create(new Date())
        ),
      ],
    };
  }
}

export class TriggerUpdatedAtPlugin implements KyselyPlugin {
  private readonly transformer = new TriggerUpdatedAtTransformer();
  transformQuery({ node }: PluginTransformQueryArgs): RootOperationNode {
    return this.transformer.transformNode(node);
  }
  transformResult({
    result,
  }: PluginTransformResultArgs): Promise<QueryResult<UnknownRow>> {
    return Promise.resolve(result);
  }
}

export class TriggerUpdatedAtError extends Error {
  constructor(message: string, readonly node?: OperationNode) {
    super(`TriggerUpdatedAtPlugin: ${message}`);
  }
}
