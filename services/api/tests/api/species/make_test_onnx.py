"""Make tiny-dinov2.onnx, the small test model of test_species_model.py, in this folder.

Run it from services/api with the onnx package, which is not a dependency of the API:
    uv run --with onnx==1.20.0 python tests/api/species/make_test_onnx.py

The model has the input and the output of DINOv2 small, but it is not DINOv2. Its output row
0 (the CLS row) is the mean of each colour channel of the first pixel column, so a red photo
and a blue photo give different embeddings with 3 values.
"""

from pathlib import Path

import onnx
from onnx import TensorProto, helper

pixels = helper.make_tensor_value_info("pixel_values", TensorProto.FLOAT, ["n", 3, 224, 224])
hidden = helper.make_tensor_value_info("last_hidden_state", TensorProto.FLOAT, ["n", 224, 3])
nodes = [
    helper.make_node("ReduceMean", ["pixel_values"], ["columns"], axes=[2], keepdims=0),
    helper.make_node("Transpose", ["columns"], ["last_hidden_state"], perm=[0, 2, 1]),
]
graph = helper.make_graph(nodes, "tiny-dinov2", [pixels], [hidden])
model = helper.make_model(graph, opset_imports=[helper.make_opsetid("", 13)], ir_version=7)
model.producer_name = "pawkind-test"
onnx.checker.check_model(model)
onnx.save(model, Path(__file__).parent / "tiny-dinov2.onnx")
